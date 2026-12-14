using Microsoft.EntityFrameworkCore;
using Makanak.Infrastructure.Data;

namespace Makanak.Tests;

public sealed class PhoneNumberMigrationTests
{
    [SkippableFact]
    public async Task AddUniquePhoneNumberIndex_NormalizesAndDeduplicatesExistingValues()
    {
        Skip.IfNot(
            await SqlServerTestServer.IsAvailableAsync(),
            "No SQL Server instance (LocalDB) is available on this machine.");

        var databaseName = $"Makanak_PhoneMigration_{Guid.NewGuid():N}";
        var connectionString = SqlServerTestServer.BuildConnectionString(databaseName);
        var suffix = Guid.NewGuid().ToString("N");
        var keeperEmail = $"phone-keeper-{suffix}@test.local";
        var nationalFormatEmail = $"phone-national-{suffix}@test.local";
        var internationalFormatEmail = $"phone-international-{suffix}@test.local";
        var distinctPhoneEmail = $"phone-distinct-{suffix}@test.local";
        var blankPhoneEmail = $"phone-blank-{suffix}@test.local";

        try
        {
            await using var db = CreateContext(connectionString);
            await db.Database.MigrateAsync("20261213194045_AddOfferViewingScheduleAndHandoff");

            await InsertLegacyUserAsync(db, keeperEmail, "01012345678");
            await InsertLegacyUserAsync(db, nationalFormatEmail, "201012345678");
            await InsertLegacyUserAsync(db, internationalFormatEmail, "00201012345678");
            await InsertLegacyUserAsync(db, distinctPhoneEmail, "+201012345679");
            await InsertLegacyUserAsync(db, blankPhoneEmail, "   ");

            await db.Database.MigrateAsync();

            var emails = new[]
            {
                keeperEmail,
                nationalFormatEmail,
                internationalFormatEmail,
                distinctPhoneEmail,
                blankPhoneEmail
            };

            var phoneNumbers = await db.Users
                .AsNoTracking()
                .Where(user => emails.Contains(user.Email!))
                .ToDictionaryAsync(user => user.Email!, user => user.PhoneNumber);

            Assert.Equal("+201012345678", phoneNumbers[keeperEmail]);
            Assert.Null(phoneNumbers[nationalFormatEmail]);
            Assert.Null(phoneNumbers[internationalFormatEmail]);
            Assert.Equal("+201012345679", phoneNumbers[distinctPhoneEmail]);
            Assert.Null(phoneNumbers[blankPhoneEmail]);
        }
        finally
        {
            await SqlServerTestServer.TryDropDatabaseAsync(databaseName);
        }
    }

    private static ApplicationDbContext CreateContext(string connectionString) =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer(connectionString)
            .Options);

    private static Task<int> InsertLegacyUserAsync(
        ApplicationDbContext db,
        string email,
        string? phoneNumber) =>
        db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO [dbo].[AspNetUsers]
                ([PublicId], [FullName], [UserType], [CreatedAtUtc], [UserName], [NormalizedUserName],
                 [Email], [NormalizedEmail], [EmailConfirmed], [PhoneNumber], [PhoneNumberConfirmed],
                 [TwoFactorEnabled], [LockoutEnabled], [AccessFailedCount])
            VALUES
                (NEWID(), N'Migration Test User', 2, SYSUTCDATETIME(), {email}, {email.ToUpperInvariant()},
                 {email}, {email.ToUpperInvariant()}, 0, {phoneNumber}, 0, 0, 0, 0);
            """);
}
