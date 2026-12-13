using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Makanak.Infrastructure.Data.Schema;

public sealed record DatabaseStartupOptions(bool ApplyMigrations = true, bool RepairSchemaDrift = true)
{
    public static DatabaseStartupOptions FromConfiguration(IConfiguration configuration) => new(
        ApplyMigrations: configuration.GetValue("Database:ApplyMigrations", true),
        RepairSchemaDrift: configuration.GetValue("Database:RepairSchemaDrift", true));
}

/// <summary>
/// Brings the database schema in line with the EF Core model during application start-up.
/// <para>
/// Two independent steps run in order:
/// <list type="number">
/// <item><b>Migrations</b> – a fresh database is created from the migration history; an existing
/// database that was provisioned outside the migration pipeline (no <c>__EFMigrationsHistory</c>)
/// is adopted instead of being re-created.</item>
/// <item><b>Schema reconciliation</b> – repairs structural drift that no migration can describe,
/// such as legacy columns that the current model no longer maps.</item>
/// </list>
/// Both steps are idempotent and safe to run on every start-up.
/// </para>
/// </summary>
public static class DatabaseSchemaInitializer
{
    public static async Task InitializeAsync(
        ApplicationDbContext context,
        ILogger logger,
        DatabaseStartupOptions options,
        CancellationToken cancellationToken = default)
    {
        if (!string.Equals(context.Database.ProviderName, SqlServerSchemaReconciler.SqlServerProviderName, StringComparison.Ordinal))
        {
            logger.LogDebug("Database schema initialisation skipped for provider '{Provider}'.", context.Database.ProviderName);
            return;
        }

        if (options.ApplyMigrations)
        {
            try
            {
                await EnsureSchemaAsync(context, logger, cancellationToken);
            }
            catch (Exception exception)
            {
                logger.LogError(
                    exception,
                    "EF Core migrations could not be applied. The application will start with the existing schema so reads keep working.");
            }
        }

        if (options.RepairSchemaDrift)
        {
            try
            {
                var result = await SqlServerSchemaReconciler.ReconcileAsync(context, logger, cancellationToken);

                foreach (var warning in result.Warnings)
                {
                    logger.LogWarning("Database schema: {Warning}", warning);
                }

                if (result.Changed)
                {
                    logger.LogWarning(
                        "Database schema reconciled against the EF Core model: {Count} repair(s) applied. Details: {Details}",
                        result.Applied.Count,
                        string.Join(" | ", result.Applied));
                }
            }
            catch (Exception exception)
            {
                logger.LogError(exception, "Database schema reconciliation failed. The application will keep running with the current schema.");
            }
        }
    }

    private static async Task EnsureSchemaAsync(
        ApplicationDbContext context,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        HashSet<string> tables;

        try
        {
            tables = await SqlServerSchemaReconciler.ReadTableNamesAsync(context, cancellationToken);
        }
        catch (Exception exception)
        {
            logger.LogInformation(
                exception,
                "The database could not be inspected; applying all migrations (it probably does not exist yet).");

            await context.Database.MigrateAsync(cancellationToken);
            return;
        }

        var hasApplicationSchema = tables.Contains("dbo.Offers");
        var hasMigrationHistory = tables.Contains("dbo.__EFMigrationsHistory");

        if (hasApplicationSchema && !hasMigrationHistory)
        {
            await BaselineExistingDatabaseAsync(context, logger, cancellationToken);
        }

        var pending = (await context.Database.GetPendingMigrationsAsync(cancellationToken)).ToList();

        if (pending.Count == 0)
        {
            logger.LogInformation("Database schema is up to date; no pending EF Core migrations.");
            return;
        }

        logger.LogInformation(
            "Applying {Count} pending EF Core migration(s): {Migrations}",
            pending.Count,
            string.Join(", ", pending));

        await context.Database.MigrateAsync(cancellationToken);
    }

    /// <summary>
    /// Adopts a database whose schema was provisioned by hand or by an earlier build: records the
    /// current migrations in the history table without trying to re-create existing objects.
    /// Any column those migrations would have added is still created by the reconciliation step.
    /// </summary>
    private static async Task BaselineExistingDatabaseAsync(
        ApplicationDbContext context,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        var historyRepository = context.GetService<IHistoryRepository>();
        await context.Database.ExecuteSqlRawAsync(historyRepository.GetCreateIfNotExistsScript(), cancellationToken);

        var migrations = context.Database.GetMigrations().ToList();

        foreach (var migration in migrations)
        {
            var insertScript = historyRepository.GetInsertScript(new HistoryRow(migration, ProductInfo.GetVersion()));
            await context.Database.ExecuteSqlRawAsync(insertScript, cancellationToken);
        }

        logger.LogWarning(
            "Existing database adopted: {Count} migration(s) recorded as applied because the 'Offers' schema already exists but '__EFMigrationsHistory' was missing.",
            migrations.Count);
    }
}
