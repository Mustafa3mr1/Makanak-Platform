using Makanak.Infrastructure.Data.Schema;
using Xunit;

namespace Makanak.Tests;

/// <summary>
/// Regression coverage for the production failure of <c>POST /api/Offers</c> (HTTP 500).
/// <para>
/// A table that contains a <c>NOT NULL</c> column without a default, which the EF Core model does
/// not map, can never be inserted into: EF omits the column, SQL Server raises error 515 and the
/// request fails. <c>SELECT</c> and <c>UPDATE</c> keep working, which is why the deployed API could
/// read offers and counter offers while creating a new offer returned 500.
/// </para>
/// </summary>
public class SchemaRepairPlannerTests
{
    private static readonly ModelColumnInfo[] OffersModelColumns =
    [
        new("Id", "bigint", IsNullable: false, DefaultValueSql: null, IsComputed: false, IsKey: true, IsStoreGenerated: true),
        new("PropertyId", "bigint", IsNullable: false, DefaultValueSql: null, IsComputed: false),
        new("SeekerId", "bigint", IsNullable: false, DefaultValueSql: null, IsComputed: false),
        new("InitialPrice", "decimal(18,2)", IsNullable: false, DefaultValueSql: null, IsComputed: false),
        new("CounterPrice", "decimal(18,2)", IsNullable: true, DefaultValueSql: null, IsComputed: false),
        new("Status", "int", IsNullable: false, DefaultValueSql: null, IsComputed: false),
        new("RoundNumber", "int", IsNullable: false, DefaultValueSql: null, IsComputed: false),
        new("RowVersion", "rowversion", IsNullable: false, DefaultValueSql: null, IsComputed: false),
        new("PublicId", "uniqueidentifier", IsNullable: false, DefaultValueSql: null, IsComputed: false),
        new("CreatedAt", "datetime2", IsNullable: false, DefaultValueSql: null, IsComputed: false),
        new("UpdatedAt", "datetime2", IsNullable: true, DefaultValueSql: null, IsComputed: false)
    ];

    private static DatabaseColumnInfo[] MatchingDatabaseColumns() =>
    [
        new("Id", "bigint", IsNullable: false, HasDefaultConstraint: false, IsComputed: false, IsKey: true, IsIdentity: true),
        new("PropertyId", "bigint", IsNullable: false, HasDefaultConstraint: false, IsComputed: false),
        new("SeekerId", "bigint", IsNullable: false, HasDefaultConstraint: false, IsComputed: false),
        new("InitialPrice", "decimal(18,2)", IsNullable: false, HasDefaultConstraint: false, IsComputed: false),
        new("CounterPrice", "decimal(18,2)", IsNullable: true, HasDefaultConstraint: false, IsComputed: false),
        new("Status", "int", IsNullable: false, HasDefaultConstraint: false, IsComputed: false),
        new("RoundNumber", "int", IsNullable: false, HasDefaultConstraint: false, IsComputed: false),
        new("RowVersion", "timestamp", IsNullable: false, HasDefaultConstraint: false, IsComputed: false),
        new("PublicId", "uniqueidentifier", IsNullable: false, HasDefaultConstraint: false, IsComputed: false),
        new("CreatedAt", "datetime2(7)", IsNullable: false, HasDefaultConstraint: false, IsComputed: false),
        new("UpdatedAt", "datetime2(7)", IsNullable: true, HasDefaultConstraint: false, IsComputed: false)
    ];

    [Fact]
    public void MatchingSchema_ProducesNoRepairs()
    {
        var operations = SchemaRepairPlanner.Plan("dbo", "Offers", OffersModelColumns, MatchingDatabaseColumns());

        Assert.Empty(operations);
    }

    [Fact]
    public void LegacyNotNullColumnWithoutDefault_IsMadeNullable()
    {
        // This is the exact MonsterASP drift: an old build created a column that the current
        // model does not know about, and removing it never reached the database.
        var databaseColumns = MatchingDatabaseColumns()
            .Append(new DatabaseColumnInfo("LegacyOwnerNote", "nvarchar(200)", IsNullable: false, HasDefaultConstraint: false, IsComputed: false))
            .ToArray();

        var operations = SchemaRepairPlanner.Plan("dbo", "Offers", OffersModelColumns, databaseColumns);

        var repair = Assert.Single(operations);
        Assert.Equal(SchemaRepairAction.MakeColumnNullable, repair.Action);
        Assert.Equal("LegacyOwnerNote", repair.Column);
        Assert.Contains("ALTER TABLE [dbo].[Offers] ALTER COLUMN [LegacyOwnerNote] nvarchar(200) NULL", repair.Sql);
        Assert.Contains("error 515", repair.Reason);
    }

    [Fact]
    public void LegacyNullableOrDefaultedColumns_AreLeftAlone()
    {
        var databaseColumns = MatchingDatabaseColumns()
            .Append(new DatabaseColumnInfo("LegacyNullable", "nvarchar(50)", IsNullable: true, HasDefaultConstraint: false, IsComputed: false))
            .Append(new DatabaseColumnInfo("LegacyDefaulted", "int", IsNullable: false, HasDefaultConstraint: true, IsComputed: false))
            .Append(new DatabaseColumnInfo("LegacyComputed", "int", IsNullable: false, HasDefaultConstraint: false, IsComputed: true))
            .ToArray();

        var operations = SchemaRepairPlanner.Plan("dbo", "Offers", OffersModelColumns, databaseColumns);

        Assert.Empty(operations);
    }

    [Fact]
    public void ColumnMissingFromDatabase_IsAddedWithSafeDefault()
    {
        var databaseColumns = MatchingDatabaseColumns()
            .Where(c => c.Name != "CounterPrice")
            .ToArray();

        var operations = SchemaRepairPlanner.Plan("dbo", "Offers", OffersModelColumns, databaseColumns);

        var repair = Assert.Single(operations);
        Assert.Equal(SchemaRepairAction.AddMissingColumn, repair.Action);
        Assert.Equal("CounterPrice", repair.Column);
        Assert.Contains("ALTER TABLE [dbo].[Offers] ADD [CounterPrice] decimal(18,2) NULL", repair.Sql);
    }

    [Fact]
    public void RowVersionStoredAsVarbinary_IsRebuiltAsRowVersion()
    {
        var databaseColumns = MatchingDatabaseColumns();
        var rowVersionIndex = Array.FindIndex(databaseColumns, c => c.Name == "RowVersion");
        databaseColumns[rowVersionIndex] = new DatabaseColumnInfo("RowVersion", "varbinary(8)", IsNullable: false, HasDefaultConstraint: false, IsComputed: false);

        var operations = SchemaRepairPlanner.Plan("dbo", "Offers", OffersModelColumns, databaseColumns);

        var repair = Assert.Single(operations);
        Assert.Equal(SchemaRepairAction.RebuildRowVersionColumn, repair.Action);
        Assert.Contains("DROP COLUMN [RowVersion]", repair.Sql);
        Assert.Contains("ADD [RowVersion] rowversion NOT NULL", repair.Sql);
    }

    [Fact]
    public void NullableModelColumnStoredNotNull_IsMadeNullable()
    {
        // CounterPrice is nullable in the model, so EF Core writes an explicit NULL. If the
        // deployed column was created as NOT NULL, every INSERT fails with SQL Server 515.
        var databaseColumns = MatchingDatabaseColumns();
        var counterPriceIndex = Array.FindIndex(databaseColumns, c => c.Name == "CounterPrice");
        databaseColumns[counterPriceIndex] = databaseColumns[counterPriceIndex] with { IsNullable = false };

        var operations = SchemaRepairPlanner.Plan("dbo", "Offers", OffersModelColumns, databaseColumns);

        var repair = Assert.Single(operations);
        Assert.Equal(SchemaRepairAction.MakeNullableColumnNullable, repair.Action);
        Assert.Equal("CounterPrice", repair.Column);
        Assert.Contains("ALTER TABLE [dbo].[Offers] ALTER COLUMN [CounterPrice] decimal(18,2) NULL", repair.Sql);
    }

    [Fact]
    public void KeyColumnWithoutIdentity_IsGivenSequenceDefault()
    {
        // EF Core omits store-generated key columns from INSERT and reads them back with
        // OUTPUT INSERTED. Without IDENTITY the insert cannot produce a key (error 515).
        var databaseColumns = MatchingDatabaseColumns();
        var idIndex = Array.FindIndex(databaseColumns, c => c.Name == "Id");
        databaseColumns[idIndex] = databaseColumns[idIndex] with { IsIdentity = false };

        var operations = SchemaRepairPlanner.Plan("dbo", "Offers", OffersModelColumns, databaseColumns);

        var repair = Assert.Single(operations);
        Assert.Equal(SchemaRepairAction.MakeGeneratedKeyInsertable, repair.Action);
        Assert.Equal("Id", repair.Column);
        Assert.Contains("CREATE SEQUENCE [dbo].[Offers_Id_AutoRepair_Seq]", repair.Sql);
        Assert.Contains("DEFAULT (NEXT VALUE FOR [dbo].[Offers_Id_AutoRepair_Seq]) FOR [Id]", repair.Sql);
    }

    [Theory]
    [InlineData("rowversion", true)]
    [InlineData("timestamp", true)]
    [InlineData("byte[]", false)]
    public void IsRowVersion_RecognisesSqlServerTypes(string storeType, bool expected)
    {
        Assert.Equal(expected, SchemaRepairPlanner.IsRowVersion(storeType));
    }
}
