using System.Data;
using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.Extensions.Logging;

namespace Makanak.Infrastructure.Data.Schema;

public sealed class SchemaReconciliationResult
{
    public List<string> Applied { get; } = new();
    public List<string> Warnings { get; } = new();
    public bool Changed => Applied.Count > 0;
}

/// <summary>
/// Compares the live SQL Server schema with the EF Core model and repairs the drift that the
/// application can safely repair on its own:
/// <list type="bullet">
/// <item>legacy NOT NULL columns without a default that the model no longer maps → made nullable;</item>
/// <item>model columns missing from the database → added;</item>
/// <item>rowversion columns stored as plain varbinary → rebuilt as real <c>rowversion</c>;</item>
/// <item>model indexes missing from the database → created.</item>
/// </list>
/// It never drops user data (the single column rebuild is a rowversion, which stores no data).
/// </summary>
public static class SqlServerSchemaReconciler
{
    public const string SqlServerProviderName = "Microsoft.EntityFrameworkCore.SqlServer";

    public static async Task<SchemaReconciliationResult> ReconcileAsync(
        ApplicationDbContext context,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        var result = new SchemaReconciliationResult();

        if (!string.Equals(context.Database.ProviderName, SqlServerProviderName, StringComparison.Ordinal))
        {
            result.Warnings.Add($"Schema reconciliation skipped for provider '{context.Database.ProviderName}'.");
            return result;
        }

        var relationalModel = context.Model.GetRelationalModel();
        var existingTables = await ReadTableNamesAsync(context, cancellationToken);

        foreach (var table in relationalModel.Tables)
        {
            var schema = table.Schema ?? "dbo";
            var qualifiedName = $"{schema}.{table.Name}";

            if (!existingTables.Contains(qualifiedName))
            {
                result.Warnings.Add($"Table '{qualifiedName}' is missing; it should be created by an EF Core migration.");
                continue;
            }

            var databaseColumns = await ReadColumnsAsync(context, schema, table.Name, cancellationToken);
            var primaryKeyColumns = (table.PrimaryKey?.Columns ?? [])
                .Select(c => c.Name)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var modelColumns = table.Columns
                .Select(c => new ModelColumnInfo(
                    c.Name,
                    c.StoreType,
                    c.IsNullable,
                    c.DefaultValueSql,
                    c.ComputedColumnSql is not null,
                    IsKey: primaryKeyColumns.Contains(c.Name),
                    IsStoreGenerated: c.PropertyMappings.Any(
                        m => m.Property.ValueGenerated == ValueGenerated.OnAdd)))
                .ToList();

            var operations = SchemaRepairPlanner.Plan(schema, table.Name, modelColumns, databaseColumns);

            // A missing key column cannot be repaired by adding a plain column, and it means
            // migrations never ran against this database. Report it instead of guessing.
            foreach (var key in primaryKeyColumns)
            {
                if (!databaseColumns.Any(c => string.Equals(c.Name, key, StringComparison.OrdinalIgnoreCase)))
                {
                    result.Warnings.Add($"Primary key column '{qualifiedName}.{key}' is missing; the table was not created by the EF Core migrations.");
                }
            }

            if (operations.Count > 0)
            {
                try
                {
                    await ApplyOperationsAsync(context, operations, qualifiedName, result, logger, cancellationToken);
                }
                catch (Exception exception)
                {
                    // One unrepaired table must not stop the repair of the others: the whole
                    // point of this pass is to keep every table insertable.
                    result.Warnings.Add($"Could not repair '{qualifiedName}': {exception.Message}");
                    logger.LogError(exception, "Schema drift repair failed for table {Table}.", qualifiedName);
                }
            }

            try
            {
                await EnsureIndexesAsync(context, table, schema, result, logger, cancellationToken);
            }
            catch (Exception exception)
            {
                result.Warnings.Add($"Could not create missing indexes on '{qualifiedName}': {exception.Message}");
                logger.LogError(exception, "Schema drift index repair failed for table {Table}.", qualifiedName);
            }
        }

        return result;
    }

    public static async Task<HashSet<string>> ReadTableNamesAsync(
        ApplicationDbContext context,
        CancellationToken cancellationToken = default)
    {
        var connection = context.Database.GetDbConnection();
        var shouldClose = connection.State != ConnectionState.Open;

        if (shouldClose)
        {
            await connection.OpenAsync(cancellationToken);
        }

        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText =
                "SELECT s.name + '.' + t.name FROM sys.tables AS t " +
                "INNER JOIN sys.schemas AS s ON s.schema_id = t.schema_id";

            var tables = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                tables.Add(reader.GetString(0));
            }

            return tables;
        }
        finally
        {
            if (shouldClose)
            {
                await connection.CloseAsync();
            }
        }
    }

    private static async Task<List<DatabaseColumnInfo>> ReadColumnsAsync(
        ApplicationDbContext context,
        string schema,
        string table,
        CancellationToken cancellationToken)
    {
        var connection = context.Database.GetDbConnection();
        var shouldClose = connection.State != ConnectionState.Open;

        if (shouldClose)
        {
            await connection.OpenAsync(cancellationToken);
        }

        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText = """
                SELECT c.name,
                       ty.name,
                       c.max_length,
                       c.precision,
                       c.scale,
                       c.is_nullable,
                       CONVERT(bit, CASE WHEN c.default_object_id <> 0 THEN 1 ELSE 0 END),
                       CONVERT(bit, c.is_computed),
                       CONVERT(bit, c.is_identity),
                       CONVERT(bit, CASE WHEN EXISTS (
                           SELECT 1
                           FROM sys.indexes AS i
                           INNER JOIN sys.index_columns AS ic
                               ON ic.object_id = i.object_id AND ic.index_id = i.index_id
                           WHERE i.object_id = c.object_id
                             AND i.is_primary_key = 1
                             AND ic.column_id = c.column_id
                       ) THEN 1 ELSE 0 END)
                FROM sys.columns AS c
                INNER JOIN sys.types AS ty ON ty.user_type_id = c.user_type_id
                WHERE c.object_id = OBJECT_ID(@qualifiedTable)
                ORDER BY c.column_id
                """;

            var qualifiedTable = command.CreateParameter();
            qualifiedTable.ParameterName = "@qualifiedTable";
            qualifiedTable.Value = $"{SchemaRepairPlanner.Quote(schema)}.{SchemaRepairPlanner.Quote(table)}";
            command.Parameters.Add(qualifiedTable);

            var columns = new List<DatabaseColumnInfo>();
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                var typeName = reader.GetString(1);
                var maxLength = reader.GetInt16(2);
                var precision = reader.GetByte(3);
                var scale = reader.GetByte(4);

                columns.Add(new DatabaseColumnInfo(
                    reader.GetString(0),
                    FormatStoreType(typeName, maxLength, precision, scale),
                    reader.GetBoolean(5),
                    reader.GetBoolean(6),
                    reader.GetBoolean(7),
                    IsKey: reader.GetBoolean(9),
                    IsIdentity: reader.GetBoolean(8)));
            }

            return columns;
        }
        finally
        {
            if (shouldClose)
            {
                await connection.CloseAsync();
            }
        }
    }

    private static async Task ApplyOperationsAsync(
        ApplicationDbContext context,
        IReadOnlyList<SchemaRepairOperation> operations,
        string qualifiedName,
        SchemaReconciliationResult result,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);

        foreach (var operation in operations)
        {
            await context.Database.ExecuteSqlRawAsync(operation.Sql, cancellationToken);
            result.Applied.Add($"{operation.Action} on {qualifiedName}.{operation.Column}: {operation.Reason}");

            logger.LogWarning(
                "Schema drift repaired: {Action} on {Table}.{Column}. {Reason}",
                operation.Action, qualifiedName, operation.Column, operation.Reason);
        }

        await transaction.CommitAsync(cancellationToken);
    }

    private static async Task EnsureIndexesAsync(
        ApplicationDbContext context,
        ITable table,
        string schema,
        SchemaReconciliationResult result,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        var connection = context.Database.GetDbConnection();
        var shouldClose = connection.State != ConnectionState.Open;

        if (shouldClose)
        {
            await connection.OpenAsync(cancellationToken);
        }

        HashSet<string> existingIndexes;
        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText =
                "SELECT i.name FROM sys.indexes AS i WHERE i.object_id = OBJECT_ID(@qualifiedTable) AND i.name IS NOT NULL";

            var qualifiedTable = command.CreateParameter();
            qualifiedTable.ParameterName = "@qualifiedTable";
            qualifiedTable.Value = $"{SchemaRepairPlanner.Quote(schema)}.{SchemaRepairPlanner.Quote(table.Name)}";
            command.Parameters.Add(qualifiedTable);

            existingIndexes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                existingIndexes.Add(reader.GetString(0));
            }
        }
        finally
        {
            if (shouldClose)
            {
                await connection.CloseAsync();
            }
        }

        foreach (var index in table.Indexes)
        {
            if (string.IsNullOrWhiteSpace(index.Name) || existingIndexes.Contains(index.Name))
            {
                continue;
            }

            var columns = string.Join(", ", index.Columns.Select(c => SchemaRepairPlanner.Quote(c.Name)));
            var unique = index.IsUnique ? "UNIQUE " : string.Empty;
            var filter = string.IsNullOrWhiteSpace(index.Filter) ? string.Empty : $" WHERE {index.Filter}";

            var sql =
                $"CREATE {unique}INDEX {SchemaRepairPlanner.Quote(index.Name)} ON " +
                $"{SchemaRepairPlanner.Quote(schema)}.{SchemaRepairPlanner.Quote(table.Name)} ({columns}){filter};";

            await context.Database.ExecuteSqlRawAsync(sql, cancellationToken);
            result.Applied.Add($"CreateIndex {index.Name} on {schema}.{table.Name}.");
            logger.LogWarning("Schema drift repaired: created missing index {Index} on {Table}.", index.Name, table.Name);
        }
    }

    private static string FormatStoreType(string typeName, short maxLength, byte precision, byte scale)
    {
        return typeName.ToLowerInvariant() switch
        {
            "nvarchar" or "nchar" => $"{typeName}({(maxLength < 0 ? "max" : (maxLength / 2).ToString())})",
            "varchar" or "char" or "varbinary" or "binary" => $"{typeName}({(maxLength < 0 ? "max" : maxLength.ToString())})",
            "decimal" or "numeric" => $"{typeName}({precision},{scale})",
            "datetime2" or "datetimeoffset" or "time" => $"{typeName}({scale})",
            _ => typeName
        };
    }
}
