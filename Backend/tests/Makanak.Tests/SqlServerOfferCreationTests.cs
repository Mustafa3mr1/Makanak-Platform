using System.Data;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Makanak.Application.DTOs.Auth;
using Makanak.Application.DTOs.Offers;
using Makanak.Application.DTOs.Properties;
using Makanak.Domain.Enums;
using Makanak.Infrastructure.Data;
using Xunit;

namespace Makanak.Tests;

/// <summary>
/// End-to-end regression test for <c>POST /api/Offers</c> against a real SQL Server database whose
/// schema has drifted away from the EF Core model — the exact situation that produced HTTP 500 on
/// the MonsterASP deployment while the same request worked against a freshly migrated local database.
/// <para>
/// The test creates the database through the real migration pipeline, injects a legacy
/// <c>NOT NULL</c> column without a default on <c>Offers</c>, boots the API (which reconciles the
/// schema on start-up) and then submits an offer over HTTP. It asserts that the offer and the
/// Round&nbsp;1 history row are persisted.
/// </para>
/// <para>
/// A SQL Server instance is required (SQL Server LocalDB on Windows). Where none is available the
/// test is skipped instead of failing; <see cref="SchemaRepairPlannerTests"/> still covers the
/// repair logic on every platform.
/// </para>
/// </summary>
public class SqlServerOfferCreationTests
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() }
    };

    [SkippableFact]
    public async Task PostOffer_WithLegacySchemaDrift_RepairsSchemaAndPersistsRoundOneHistory()
    {
        Skip.IfNot(await SqlServerTestServer.IsAvailableAsync(), "No SQL Server instance (LocalDB) is available on this machine.");

        const string legacyColumn = "LegacyNegotiationNote";
        var databaseName = $"Makanak_OfferRegression_{Guid.NewGuid():N}";
        var connectionString = SqlServerTestServer.BuildConnectionString(databaseName);

        try
        {
            // ── 1. Create the schema exactly the way production should: through EF migrations ──
            await using (var migrationContext = CreateContext(connectionString))
            {
                await migrationContext.Database.MigrateAsync();
            }

            // ── 2. Reproduce the deployed drift: a NOT NULL column with no default that the
            //       current model does not map. EF Core cannot supply it on INSERT, so every
            //       offer creation fails with SQL Server error 515 ("Cannot insert the value NULL").
            await using (var driftContext = CreateContext(connectionString))
            {
                await driftContext.Database.ExecuteSqlRawAsync(
                    $"ALTER TABLE [Offers] ADD [{legacyColumn}] nvarchar(200) NOT NULL CONSTRAINT [DF_Offers_{legacyColumn}] DEFAULT '';");
                await driftContext.Database.ExecuteSqlRawAsync(
                    $"ALTER TABLE [Offers] DROP CONSTRAINT [DF_Offers_{legacyColumn}];");
            }

            // ── 3. Boot the API. Start-up runs migrations + schema reconciliation ──
            using var factory = new SqlServerWebApplicationFactory(connectionString);
            using var client = factory.CreateClient();

            // ── 4. Owner registers, then publishes a property ──
            var ownerAuth = await RegisterAsync(client, UserType.Owner, "Sql Owner", "+201200000001");
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth.Token);

            var propertyResponse = await client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
                Title: "SQL Server Regression Apartment",
                Description: "Property used by the offer creation regression test",
                Price: 3_000_000m,
                ListingType: ListingType.Sale,
                PropertyType: PropertyType.Apartment,
                City: "Cairo",
                Address: "Regression Address 1",
                Bedrooms: 3,
                Bathrooms: 2,
                AreaSqm: 150m,
                Latitude: 30.0m,
                Longitude: 31.0m,
                Features: new[] { "Parking" }));

            Assert.Equal(HttpStatusCode.Created, propertyResponse.StatusCode);
            var property = await propertyResponse.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions);
            Assert.NotNull(property);

            // ── 5. Seeker submits the initial offer (Round 1) ──
            var seekerAuth = await RegisterAsync(client, UserType.Seeker, "Sql Seeker", "+201200000002");
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerAuth.Token);

            var offerResponse = await client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(
                PropertyPublicId: property!.PublicId,
                InitialPrice: 2_700_000m));

            var body = await offerResponse.Content.ReadAsStringAsync();
            Assert.True(offerResponse.StatusCode == HttpStatusCode.Created, $"Expected 201 Created but got {(int)offerResponse.StatusCode}: {body}");

            var createdOffer = await offerResponse.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
            Assert.NotNull(createdOffer);
            Assert.Equal(OfferStatus.Pending, createdOffer!.Status);
            Assert.Equal(1, createdOffer.RoundNumber);

            // ── 6. Both the offer and the Round 1 history row must be persisted ──
            await using var verificationContext = CreateContext(connectionString);

            var offer = await verificationContext.Offers.AsNoTracking().SingleAsync();
            Assert.Equal(2_700_000m, offer.InitialPrice);
            Assert.Equal(1, offer.RoundNumber);
            Assert.Equal(OfferStatus.Pending, offer.Status);

            var history = await verificationContext.NegotiationHistories.AsNoTracking().SingleAsync();
            Assert.Equal(offer.Id, history.OfferId);
            Assert.Equal(1, history.RoundNumber);
            Assert.Equal(NegotiationActionType.Submitted, history.ActionType);
            Assert.Equal(2_700_000m, history.ProposedPrice);

            // ── 7. The drifted column was repaired (made nullable), unblocking future inserts ──
            Assert.True(await IsColumnNullableAsync(connectionString, "Offers", legacyColumn),
                $"Expected '{legacyColumn}' to be repaired to NULL, otherwise INSERT INTO Offers fails with error 515.");
        }
        finally
        {
            await SqlServerTestServer.TryDropDatabaseAsync(databaseName);
        }
    }

    private static async Task<AuthResponseDto> RegisterAsync(HttpClient client, UserType userType, string fullName, string phone)
    {
        var email = $"sql_{userType.ToString().ToLowerInvariant()}_{Guid.NewGuid():N}@test.com";
        var response = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: fullName,
            Email: email,
            Password: "Password123!",
            UserType: userType,
            PhoneNumber: phone));

        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.IsSuccessStatusCode, $"Registration failed with {(int)response.StatusCode}: {body}");

        var auth = await response.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        Assert.NotNull(auth);
        return auth!;
    }

    private static ApplicationDbContext CreateContext(string connectionString) =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer(connectionString)
            .Options);

    private static async Task<bool> IsColumnNullableAsync(string connectionString, string table, string column)
    {
        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync();

        await using var command = connection.CreateCommand();
        command.CommandText =
            "SELECT c.is_nullable FROM sys.columns AS c " +
            "WHERE c.object_id = OBJECT_ID(@table) AND c.name = @column";
        command.Parameters.AddWithValue("@table", $"[dbo].[{table}]");
        command.Parameters.AddWithValue("@column", column);

        var value = await command.ExecuteScalarAsync();
        return value is not null and not DBNull && Convert.ToBoolean(value);
    }
}

/// <summary>
/// Boots the real API pipeline against a SQL Server database instead of the in-memory provider.
/// Seeding stays disabled so the test fully owns its data, exactly like the existing integration tests.
/// </summary>
public sealed class SqlServerWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _connectionString;

    public SqlServerWebApplicationFactory(string connectionString) => _connectionString = connectionString;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureAppConfiguration((_, configuration) =>
        {
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = _connectionString,
                ["SeedDatabaseOnStartup"] = "false",
                ["Database:InitializeOnStartup"] = "true",
                ["Database:ApplyMigrations"] = "true",
                ["Database:RepairSchemaDrift"] = "true"
            });
        });

        builder.ConfigureServices(services =>
        {
            var descriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<ApplicationDbContext>));

            if (descriptor is not null)
            {
                services.Remove(descriptor);
            }

            services.AddDbContext<ApplicationDbContext>(options => options.UseSqlServer(_connectionString));
        });
    }
}

internal static class SqlServerTestServer
{
    private const string MasterConnectionString =
        "Server=(localdb)\\MSSQLLocalDB;Database=master;Trusted_Connection=True;TrustServerCertificate=True;Connect Timeout=15";

    private static bool? _available;

    public static async Task<bool> IsAvailableAsync()
    {
        if (_available.HasValue)
        {
            return _available.Value;
        }

        try
        {
            await using var connection = new SqlConnection(MasterConnectionString);
            await connection.OpenAsync();
            _available = connection.State == ConnectionState.Open;
        }
        catch
        {
            _available = false;
        }

        return _available.Value;
    }

    public static string BuildConnectionString(string databaseName) =>
        $"Server=(localdb)\\MSSQLLocalDB;Database={databaseName};Trusted_Connection=True;MultipleActiveResultSets=True;TrustServerCertificate=True;Connect Timeout=30";

    public static async Task TryDropDatabaseAsync(string databaseName)
    {
        try
        {
            await using var connection = new SqlConnection(MasterConnectionString);
            await connection.OpenAsync();

            await using var command = connection.CreateCommand();
            command.CommandText =
                $"IF DB_ID(@name) IS NOT NULL BEGIN " +
                $"ALTER DATABASE [{databaseName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; " +
                $"DROP DATABASE [{databaseName}]; END";
            command.Parameters.AddWithValue("@name", databaseName);
            await command.ExecuteNonQueryAsync();
        }
        catch
        {
            // Best effort cleanup: a leaked test database must never fail the test run.
        }
    }
}
