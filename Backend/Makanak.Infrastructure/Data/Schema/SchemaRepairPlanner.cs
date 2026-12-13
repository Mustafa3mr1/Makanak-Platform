namespace Makanak.Infrastructure.Data.Schema;

/// <summary>
/// Column shape as described by the EF Core model (the schema the application expects).
/// </summary>
public sealed record ModelColumnInfo(
    string Name,
    string StoreType,
    bool IsNullable,
    string? DefaultValueSql,
    bool IsComputed,
    bool IsKey = false,
    bool IsStoreGenerated = false);

/// <summary>
/// Column shape as found in the live database (the schema that actually exists).
/// </summary>
public sealed record DatabaseColumnInfo(
    string Name,
    string StoreType,
    bool IsNullable,
    bool HasDefaultConstraint,
    bool IsComputed,
    bool IsKey = false,
    bool IsIdentity = false);

public enum SchemaRepairAction
{
    AddMissingColumn,
    MakeColumnNullable,
    RebuildRowVersionColumn,
    MakeNullableColumnNullable,
    MakeGeneratedKeyInsertable
}

/// <summary>
/// A single, reviewable DDL operation that brings the database closer to the EF Core model.
/// </summary>
public sealed record SchemaRepairOperation(
    string Table,
    string Column,
    SchemaRepairAction Action,
    string Reason,
    string Sql);

/// <summary>
/// Pure comparison between the EF Core model and the live SQL Server schema.
/// <para>
/// The bug this exists for: when a table carries a column that the EF model no longer maps
/// and that column is <c>NOT NULL</c> without a default, SQL Server rejects every
/// <c>INSERT</c> issued by EF Core (error 515, "Cannot insert the value NULL into column ...").
/// <c>SELECT</c> and <c>UPDATE</c> keep working because they never supply that column, which is
/// exactly the asymmetric failure mode reported for <c>POST /api/Offers</c>:
/// reads and counter-offers succeed while creating a new offer returns HTTP 500.
/// </para>
/// <para>
/// The planner is provider-agnostic (it only produces SQL text) so it can be unit tested
/// on any platform without a SQL Server instance.
/// </para>
/// </summary>
public static class SchemaRepairPlanner
{
    public static IReadOnlyList<SchemaRepairOperation> Plan(
        string schema,
        string table,
        IReadOnlyList<ModelColumnInfo> modelColumns,
        IReadOnlyList<DatabaseColumnInfo> databaseColumns)
    {
        var operations = new List<SchemaRepairOperation>();
        var qualifiedTable = $"{Quote(schema)}.{Quote(table)}";

        var databaseByName = databaseColumns.ToDictionary(c => c.Name, StringComparer.OrdinalIgnoreCase);
        var modelByName = modelColumns.ToDictionary(c => c.Name, StringComparer.OrdinalIgnoreCase);

        // ── 1. Columns the application writes but the database does not have ──────────
        foreach (var model in modelColumns)
        {
            if (databaseByName.TryGetValue(model.Name, out var existing))
            {
                // A rowversion column must really be SQL Server `rowversion`.
                // EF Core never writes it (the database generates it), so a plain
                // NOT NULL varbinary column can never be populated on INSERT.
                if (IsRowVersion(model.StoreType) && !IsRowVersion(existing.StoreType))
                {
                    operations.Add(new SchemaRepairOperation(
                        table,
                        model.Name,
                        SchemaRepairAction.RebuildRowVersionColumn,
                        $"Column '{model.Name}' is mapped as SQL Server 'rowversion' but is stored as '{existing.StoreType}'. " +
                        "EF Core omits rowversion columns from INSERT, so every insert violates NOT NULL.",
                        $"ALTER TABLE {qualifiedTable} DROP COLUMN {Quote(model.Name)};\n" +
                        $"ALTER TABLE {qualifiedTable} ADD {Quote(model.Name)} rowversion NOT NULL;"));
                }

                // A nullable property is written as an explicit NULL by EF Core. If the
                // database column is NOT NULL, the insert fails with error 515 even when the
                // column carries a DEFAULT, because an explicit NULL never triggers a default.
                if (model.IsNullable
                    && !existing.IsNullable
                    && !existing.IsKey
                    && !existing.IsIdentity
                    && !existing.IsComputed
                    && !IsRowVersion(existing.StoreType))
                {
                    operations.Add(new SchemaRepairOperation(
                        table,
                        model.Name,
                        SchemaRepairAction.MakeNullableColumnNullable,
                        $"Column '{model.Name}' is nullable in the EF Core model but NOT NULL in the database. " +
                        "EF Core inserts an explicit NULL, which SQL Server rejects (error 515).",
                        $"ALTER TABLE {qualifiedTable} ALTER COLUMN {Quote(model.Name)} {existing.StoreType} NULL;"));
                }

                // The model expects the store to generate the key (identity), so EF Core
                // omits the column from INSERT and reads it back with OUTPUT INSERTED. If the
                // database column lost its IDENTITY property, every insert fails with 515.
                if (model.IsKey
                    && model.IsStoreGenerated
                    && !existing.IsIdentity
                    && !existing.IsComputed
                    && !IsRowVersion(existing.StoreType)
                    && IsIntegerType(existing.StoreType))
                {
                    var sequence = $"{Quote(schema)}.{Quote($"{table}_{model.Name}_AutoRepair_Seq")}";
                    var defaultConstraintName = $"DF_{table}_{model.Name}_AutoRepair";
                    var defaultConstraint = Quote(defaultConstraintName);

                    operations.Add(new SchemaRepairOperation(
                        table,
                        model.Name,
                        SchemaRepairAction.MakeGeneratedKeyInsertable,
                        $"Key column '{model.Name}' is generated by the database in the EF Core model but the database column is not IDENTITY, " +
                        "so EF Core inserts no value for it and every INSERT fails with error 515.",
                        $"""
                        DECLARE @nextKey bigint = ISNULL((SELECT MAX({Quote(model.Name)}) FROM {qualifiedTable}), 0) + 1;
                        IF OBJECT_ID(N'{sequence}', N'SO') IS NULL
                        BEGIN
                            DECLARE @createSequence nvarchar(max) =
                                N'CREATE SEQUENCE {sequence} AS bigint START WITH ' + CONVERT(nvarchar(20), @nextKey) + N' INCREMENT BY 1;';
                            EXEC sys.sp_executesql @createSequence;
                        END;
                        IF NOT EXISTS (
                            SELECT 1 FROM sys.default_constraints
                            WHERE name = N'{defaultConstraintName}'
                              AND parent_object_id = OBJECT_ID(N'{qualifiedTable}'))
                            ALTER TABLE {qualifiedTable} ADD CONSTRAINT {defaultConstraint} DEFAULT (NEXT VALUE FOR {sequence}) FOR {Quote(model.Name)};
                        """));
                }

                continue;
            }

            if (model.IsComputed || IsRowVersion(model.StoreType) || model.IsKey)
            {
                // Key columns are created by migrations; adding a primary key column as a
                // regular column would produce an invalid schema, so it is left to the
                // reconciliation warning instead of being guessed at.
                continue;
            }

            var defaultSql = model.DefaultValueSql;
            if (defaultSql is null && !model.IsNullable)
            {
                // The column is required but the model has no default: supply a neutral
                // one so ALTER TABLE works on a table that already contains rows.
                defaultSql = FallbackDefault(model.StoreType);
            }

            var nullability = model.IsNullable ? "NULL" : "NOT NULL";
            var constraintName = Quote($"DF_{table}_{model.Name}_AutoRepair");

            var sql = defaultSql is null
                ? $"ALTER TABLE {qualifiedTable} ADD {Quote(model.Name)} {model.StoreType} {nullability};"
                : $"ALTER TABLE {qualifiedTable} ADD {Quote(model.Name)} {model.StoreType} {nullability} CONSTRAINT {constraintName} DEFAULT {defaultSql};";

            operations.Add(new SchemaRepairOperation(
                table,
                model.Name,
                SchemaRepairAction.AddMissingColumn,
                $"Column '{model.Name}' is mapped by the EF Core model but is missing from the database.",
                sql));
        }

        // ── 2. Columns the database has, that the model no longer maps ───────────────
        // These are the dangerous ones: a NOT NULL column without a default can never
        // be satisfied by an EF Core INSERT because the model does not know about it.
        foreach (var database in databaseColumns)
        {
            if (modelByName.ContainsKey(database.Name))
            {
                continue;
            }

            if (database.IsComputed
                || database.IsKey
                || database.IsIdentity
                || IsRowVersion(database.StoreType)
                || database.IsNullable
                || database.HasDefaultConstraint)
            {
                // Key/identity columns cannot be altered to NULL and, in the case of an
                // identity column, SQL Server generates the value so INSERT never fails.
                continue;
            }

            operations.Add(new SchemaRepairOperation(
                table,
                database.Name,
                SchemaRepairAction.MakeColumnNullable,
                $"Column '{database.Name}' exists as NOT NULL without a default but is not mapped by the EF Core model. " +
                "Every INSERT fails with SQL Server error 515 because the application cannot supply a value.",
                $"ALTER TABLE {qualifiedTable} ALTER COLUMN {Quote(database.Name)} {database.StoreType} NULL;"));
        }

        return operations;
    }

    public static string Quote(string identifier) => $"[{identifier.Replace("]", "]]")}]";

    public static bool IsRowVersion(string storeType) =>
        storeType.Equals("rowversion", StringComparison.OrdinalIgnoreCase)
        || storeType.Equals("timestamp", StringComparison.OrdinalIgnoreCase);

    private static string FallbackDefault(string storeType)
    {
        var normalized = storeType.ToLowerInvariant();

        if (normalized.StartsWith("datetime") || normalized.StartsWith("date") || normalized.StartsWith("time") || normalized.StartsWith("smalldatetime"))
        {
            return "SYSUTCDATETIME()";
        }

        if (normalized.StartsWith("uniqueidentifier"))
        {
            return "NEWID()";
        }

        if (normalized.StartsWith("nvarchar") || normalized.StartsWith("varchar") || normalized.StartsWith("nchar") || normalized.StartsWith("char") || normalized.StartsWith("text"))
        {
            return "''";
        }

        if (normalized.StartsWith("binary") || normalized.StartsWith("varbinary") || normalized.StartsWith("image"))
        {
            return "0x";
        }

        return "0";
    }

    private static bool IsIntegerType(string storeType)
    {
        var normalized = storeType.ToLowerInvariant();
        return normalized.StartsWith("bigint")
            || normalized.StartsWith("smallint")
            || normalized.StartsWith("tinyint")
            || normalized == "int";
    }
}
