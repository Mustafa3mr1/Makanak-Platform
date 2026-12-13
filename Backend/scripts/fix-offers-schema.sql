/* =====================================================================================
   Makanak — repair the Offers schema so POST /api/Offers stops returning HTTP 500
   -------------------------------------------------------------------------------------
   Symptom
     POST /api/Offers      -> 500 (DbUpdateException)
     GET  /api/Offers/mine -> 200
     PUT  /api/Offers/{id}/counter -> 200
   That asymmetry means the schema is a superset of the EF Core model: the table contains a
   column the model does not map, which is NOT NULL and has no DEFAULT. EF Core does not
   write that column, SQL Server rejects the row (error 515, "Cannot insert the value NULL
   into column ..."), while SELECT/UPDATE keep working.

   Idempotent: safe to run repeatedly. Run it in MonsterASP WebMSSQL, SSMS or sqlcmd.
   The API also performs this reconciliation automatically on start-up
   (Backend/Makanak.Infrastructure/Data/Schema), so running this script is optional —
   it is the manual equivalent for when you cannot republish yet.

   STEP 0 — diagnose (read-only). Run this first if you want to see the exact column.
   ===================================================================================== */

SET NOCOUNT ON;

-- Columns the deployed database has, that the current EF Core model does not map.
DECLARE @mappedColumns TABLE (name sysname PRIMARY KEY);
INSERT INTO @mappedColumns (name) VALUES
    ('Id'), ('PropertyId'), ('SeekerId'), ('InitialPrice'), ('CounterPrice'),
    ('Status'), ('RoundNumber'), ('RowVersion'), ('PublicId'), ('CreatedAt'), ('UpdatedAt');

SELECT  c.column_id,
        c.name,
        ty.name + CASE
            WHEN ty.name IN ('nvarchar','nchar')          THEN '(' + CASE WHEN c.max_length < 0 THEN 'max' ELSE CAST(c.max_length / 2 AS varchar(10)) END + ')'
            WHEN ty.name IN ('varchar','char','varbinary','binary') THEN '(' + CASE WHEN c.max_length < 0 THEN 'max' ELSE CAST(c.max_length AS varchar(10)) END + ')'
            WHEN ty.name IN ('decimal','numeric')         THEN '(' + CAST(c.precision AS varchar(10)) + ',' + CAST(c.scale AS varchar(10)) + ')'
            WHEN ty.name IN ('datetime2','datetimeoffset','time') THEN '(' + CAST(c.scale AS varchar(10)) + ')'
            ELSE '' END                                                   AS data_type,
        c.is_nullable,
        CASE WHEN c.default_object_id <> 0 THEN 'yes' ELSE 'no' END       AS has_default,
        CASE WHEN c.is_computed = 1 THEN 'computed' ELSE 'plain column' END AS kind
FROM sys.columns AS c
INNER JOIN sys.types AS ty ON ty.user_type_id = c.user_type_id
WHERE c.object_id = OBJECT_ID('dbo.Offers')
  AND c.name NOT IN (SELECT name FROM @mappedColumns)
ORDER BY c.column_id;

-- ---------------------------------------------------------------------------------------
-- STEP 1 — repair: make unmapped NOT NULL columns without a default nullable.
-- This is the operation that unblocks INSERT. No rows or mapped columns are touched.
-- ---------------------------------------------------------------------------------------
BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @alterSql nvarchar(max) = N'';

    SELECT @alterSql = @alterSql +
        N'ALTER TABLE [dbo].[Offers] ALTER COLUMN ' + QUOTENAME(c.name) + N' ' +
        ty.name +
        CASE
            WHEN ty.name IN ('nvarchar','nchar')                     THEN '(' + CASE WHEN c.max_length < 0 THEN 'max' ELSE CAST(c.max_length / 2 AS varchar(10)) END + ')'
            WHEN ty.name IN ('varchar','char','varbinary','binary')  THEN '(' + CASE WHEN c.max_length < 0 THEN 'max' ELSE CAST(c.max_length AS varchar(10)) END + ')'
            WHEN ty.name IN ('decimal','numeric')                    THEN '(' + CAST(c.precision AS varchar(10)) + ',' + CAST(c.scale AS varchar(10)) + ')'
            WHEN ty.name IN ('datetime2','datetimeoffset','time')    THEN '(' + CAST(c.scale AS varchar(10)) + ')'
            ELSE ''
        END + N' NULL;' + CHAR(10)
    FROM sys.columns AS c
    INNER JOIN sys.types AS ty ON ty.user_type_id = c.user_type_id
    WHERE c.object_id = OBJECT_ID('dbo.Offers')
      AND c.is_nullable = 0
      AND c.default_object_id = 0
      AND c.is_computed = 0
      AND ty.name NOT IN ('timestamp', 'rowversion')
      AND c.name NOT IN (SELECT name FROM @mappedColumns);

    IF @alterSql <> N''
    BEGIN
        PRINT N'--- Repairing legacy NOT NULL columns on Offers ---';
        PRINT @alterSql;
        EXEC sys.sp_executesql @alterSql;
    END
    ELSE
        PRINT N'--- No unmapped NOT NULL column found on Offers (nothing to relax) ---';

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

-- ---------------------------------------------------------------------------------------
-- STEP 2 — repair RowVersion if it is not a real SQL Server rowversion column.
-- EF Core never writes a rowversion column, so a plain varbinary NOT NULL column breaks
-- every INSERT as well. A rowversion column stores no user data, so rebuilding is safe.
-- ---------------------------------------------------------------------------------------
BEGIN TRY
    IF EXISTS (
        SELECT 1 FROM sys.columns
        WHERE object_id = OBJECT_ID('dbo.Offers')
          AND name = 'RowVersion'
          AND system_type_id <> 189 /* timestamp/rowversion */)
    BEGIN
        BEGIN TRANSACTION;

        -- Drop indexes that reference RowVersion, if any exist (normally none).
        DECLARE @dropIndexes nvarchar(max) = N'';
        SELECT @dropIndexes = @dropIndexes + N'DROP INDEX ' + QUOTENAME(i.name) + N' ON [dbo].[Offers];' + CHAR(10)
        FROM sys.indexes AS i
        INNER JOIN sys.index_columns AS ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
        INNER JOIN sys.columns AS c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
        WHERE i.object_id = OBJECT_ID('dbo.Offers') AND c.name = 'RowVersion' AND i.name IS NOT NULL;

        IF @dropIndexes <> N'' EXEC sys.sp_executesql @dropIndexes;

        ALTER TABLE [dbo].[Offers] DROP COLUMN [RowVersion];
        ALTER TABLE [dbo].[Offers] ADD [RowVersion] rowversion NOT NULL;

        PRINT N'--- RowVersion rebuilt as SQL Server rowversion ---';

        COMMIT TRANSACTION;
    END
    ELSE
        PRINT N'--- RowVersion is already a SQL Server rowversion column ---';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

-- ---------------------------------------------------------------------------------------
-- STEP 3 — ensure the filtered unique index required by the negotiation rules exists.
-- ---------------------------------------------------------------------------------------
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID('dbo.Offers') AND name = 'IX_Offers_Active_Property_Seeker')
BEGIN
    CREATE UNIQUE INDEX [IX_Offers_Active_Property_Seeker]
        ON [dbo].[Offers] ([PropertyId], [SeekerId])
        WHERE [Status] IN (1, 2);
    PRINT N'--- Created index IX_Offers_Active_Property_Seeker ---';
END
ELSE
    PRINT N'--- IX_Offers_Active_Property_Seeker already exists ---';

-- ---------------------------------------------------------------------------------------
-- STEP 4 — verify.
-- ---------------------------------------------------------------------------------------
PRINT N'--- Offers column state after repair ---';
SELECT c.name, ty.name AS data_type, c.is_nullable,
       CASE WHEN c.default_object_id <> 0 THEN 'yes' ELSE 'no' END AS has_default
FROM sys.columns AS c
INNER JOIN sys.types AS ty ON ty.user_type_id = c.user_type_id
WHERE c.object_id = OBJECT_ID('dbo.Offers')
ORDER BY c.column_id;

-- If you also need the EF migration history on a database that was provisioned by hand,
-- generate an idempotent script from the repository and run it once:
--
--   dotnet ef migrations script --idempotent ^
--     --project Backend/Makanak.Infrastructure ^
--     --startup-project Backend/Makanak.Api ^
--     --output deploy/makanak-migrations.sql
--
-- The API now applies pending migrations itself on start-up, so this is only needed for
-- environments where the application is not allowed to run DDL.
