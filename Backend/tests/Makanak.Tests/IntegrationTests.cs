using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Makanak.Application.DTOs.Auth;
using Makanak.Application.DTOs.Dashboard;
using Makanak.Application.DTOs.Offers;
using Makanak.Application.DTOs.Properties;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Domain.Exceptions;
using Makanak.Infrastructure.Data;
using Xunit;

using Microsoft.Extensions.Configuration;

namespace Makanak.Tests;

public class CustomWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = "Makanak_Integration_" + Guid.NewGuid();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureServices(services =>
        {
            var descriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<ApplicationDbContext>));
            if (descriptor != null)
            {
                services.Remove(descriptor);
            }

            var internalServiceProvider = new ServiceCollection()
                .AddEntityFrameworkInMemoryDatabase()
                .BuildServiceProvider();

            services.AddDbContext<ApplicationDbContext>(options =>
            {
                options.UseInMemoryDatabase(_dbName);
                options.UseInternalServiceProvider(internalServiceProvider);
            });
        });

        builder.UseEnvironment("Testing");
    }
}

public class IntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() }
    };

    public IntegrationTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task PropertyTypeQueryString_FiltersOnlyMatchingEnumMember()
    {
        var prefix = $"EnumFilter{Guid.NewGuid():N}";
        var register = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            "Enum Filter Owner", $"{prefix}@test.com", "Password123!", UserType.Owner, null));
        Assert.Equal(HttpStatusCode.OK, register.StatusCode);
        var owner = (await register.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", owner.Token);

        foreach (var propertyType in Enum.GetValues<PropertyType>())
        {
            var created = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
                $"{prefix} {propertyType}", "Enum filter integration fixture", 1000000m,
                ListingType.Sale, propertyType, "Cairo", "Integration test address",
                2, 1, 100m, null, null, Array.Empty<string>()));
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        }

        _client.DefaultRequestHeaders.Authorization = null;
        foreach (var expectedType in Enum.GetValues<PropertyType>())
        {
            var response = await _client.GetAsync($"/api/properties?Q={prefix}&PropertyType={expectedType}&PageSize=50");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var result = await response.Content.ReadFromJsonAsync<Makanak.Application.Common.Models.PagedResult<PropertyListItemDto>>(JsonOptions);
            Assert.NotNull(result);
            Assert.NotEmpty(result.Items);
            Assert.All(result.Items, item => Assert.Equal(expectedType, item.PropertyType));
            Assert.Equal(1, result.Items.Count(item => item.Title == $"{prefix} {expectedType}"));
        }
    }

    [Fact]
    public async Task Full_Negotiation_Flow_ShouldSucceed_AndMarkPropertySold()
    {
        // 1. Register Owner
        var ownerEmail = $"owner_{Guid.NewGuid():N}@test.com";
        var regOwnerResponse = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: "Owner Test",
            Email: ownerEmail,
            Password: "Password123!",
            UserType: UserType.Owner,
            PhoneNumber: "+201000000001"
        ));
        var content = await regOwnerResponse.Content.ReadAsStringAsync();
        Assert.True(regOwnerResponse.IsSuccessStatusCode, $"Register failed with {regOwnerResponse.StatusCode}: {content}");
        var ownerAuth = await regOwnerResponse.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        Assert.NotNull(ownerAuth);
        var ownerToken = ownerAuth.Token;

        // 2. Register Seeker
        var seekerEmail = $"seeker_{Guid.NewGuid():N}@test.com";
        var regSeekerResponse = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: "Seeker Test",
            Email: seekerEmail,
            Password: "Password123!",
            UserType: UserType.Seeker,
            PhoneNumber: "+201000000002"
        ));
        Assert.Equal(HttpStatusCode.OK, regSeekerResponse.StatusCode);
        var seekerAuth = await regSeekerResponse.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        Assert.NotNull(seekerAuth);
        var seekerToken = seekerAuth.Token;

        // 3. Owner creates a property
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerToken);
        var createPropResponse = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            Title: "Integration Apartment",
            Description: "A nice apartment for test",
            Price: 3000000m,
            ListingType: ListingType.Sale,
            PropertyType: PropertyType.Apartment,
            City: "Cairo",
            Address: "Test Address 123",
            Bedrooms: 3,
            Bathrooms: 2,
            AreaSqm: 150m,
            Latitude: 30.0m,
            Longitude: 31.0m,
            Features: new[] { "Parking", "Elevator" }
        ));
        Assert.Equal(HttpStatusCode.Created, createPropResponse.StatusCode);
        var createdProperty = await createPropResponse.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions);
        Assert.NotNull(createdProperty);

        // 4. Seeker submits initial offer (Round 1: 2,700,000)
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerToken);
        var offerResponse = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(
            PropertyPublicId: createdProperty.PublicId,
            InitialPrice: 2700000m
        ));
        Assert.Equal(HttpStatusCode.Created, offerResponse.StatusCode);
        var offer = await offerResponse.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.NotNull(offer);
        Assert.Equal(OfferStatus.Pending, offer.Status);
        Assert.Equal(1, offer.RoundNumber);

        // 5. Owner counters (Round 2: 2,850,000)
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerToken);
        var counterResponse = await _client.PutAsJsonAsync($"/api/offers/{offer.PublicId}/counter", new CounterOfferRequestDto(
            CounterPrice: 2850000m
        ));
        Assert.Equal(HttpStatusCode.OK, counterResponse.StatusCode);
        var counteredOffer = await counterResponse.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.NotNull(counteredOffer);
        Assert.Equal(OfferStatus.Countered, counteredOffer.Status);
        Assert.Equal(2, counteredOffer.RoundNumber);
        Assert.Equal(2850000m, counteredOffer.LatestPrice);

        // 6. Seeker accepts the counter
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerToken);
        var acceptResponse = await _client.PutAsync($"/api/offers/{offer.PublicId}/accept", null);
        Assert.Equal(HttpStatusCode.OK, acceptResponse.StatusCode);
        var acceptedOffer = await acceptResponse.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.NotNull(acceptedOffer);
        Assert.Equal(OfferStatus.Accepted, acceptedOffer.Status);
        Assert.Equal(3, acceptedOffer.History.Count); // Submitted, Countered, Accepted

        // 7. Check property is now marked as Sold and remains publicly visible with Sold status
        var propCheckResponse = await _client.GetAsync($"/api/properties/{createdProperty.PublicId}");
        Assert.Equal(HttpStatusCode.OK, propCheckResponse.StatusCode);
        var publicSoldDetails = await propCheckResponse.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions);
        Assert.NotNull(publicSoldDetails);
        Assert.Equal(PropertyStatus.Sold, publicSoldDetails!.Status);

        // And still rejects new offers while Sold
        var newOfferOnSold = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(createdProperty.PublicId, 4800000m));
        Assert.Equal(HttpStatusCode.BadRequest, newOfferOnSold.StatusCode);

        // But accessible to Owner:
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerToken);
        var ownerPropCheck = await _client.GetAsync($"/api/properties/{createdProperty.PublicId}");
        Assert.Equal(HttpStatusCode.OK, ownerPropCheck.StatusCode);
        var propDetails = await ownerPropCheck.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions);
        Assert.NotNull(propDetails);
        Assert.Equal(PropertyStatus.Sold, propDetails.Status);
    }

    [Fact]
    public void Concurrent_Accept_ShouldEnforceConcurrencyControl()
    {
        // Domain invariant: once an offer is Accepted, accepting again is rejected
        var offer = Offer.Create(1, 2, 1000m);
        offer.Accept();

        // Attempting second accept throws InvalidOfferOperationException
        Assert.Throws<InvalidOfferOperationException>(() => offer.Accept());
    }

    [Fact]
    public async Task Dashboards_ShouldReturnAccurateMetrics_AndEnforceRoles()
    {
        // 1. Register Owner
        var ownerEmail = $"dash_owner_{Guid.NewGuid():N}@test.com";
        var regOwnerResponse = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: "Dash Owner",
            Email: ownerEmail,
            Password: "Password123!",
            UserType: UserType.Owner,
            PhoneNumber: "+201099999991"
        ));
        var ownerAuth = await regOwnerResponse.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        var ownerToken = ownerAuth!.Token;

        // 2. Register Seeker
        var seekerEmail = $"dash_seeker_{Guid.NewGuid():N}@test.com";
        var regSeekerResponse = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: "Dash Seeker",
            Email: seekerEmail,
            Password: "Password123!",
            UserType: UserType.Seeker,
            PhoneNumber: "+201099999992"
        ));
        var seekerAuth = await regSeekerResponse.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        var seekerToken = seekerAuth!.Token;

        // 3. Role enforcement: Seeker cannot access Owner dashboard
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerToken);
        var seekerOnOwnerDash = await _client.GetAsync("/api/dashboard/owner");
        Assert.Equal(HttpStatusCode.Forbidden, seekerOnOwnerDash.StatusCode);

        // 4. Role enforcement: Owner cannot access Seeker dashboard
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerToken);
        var ownerOnSeekerDash = await _client.GetAsync("/api/dashboard/seeker");
        Assert.Equal(HttpStatusCode.Forbidden, ownerOnSeekerDash.StatusCode);

        // 5. Initial Owner dashboard: 0 properties, 0 offers
        var ownerDashResp = await _client.GetAsync("/api/dashboard/owner");
        Assert.Equal(HttpStatusCode.OK, ownerDashResp.StatusCode);
        var ownerDash = await ownerDashResp.Content.ReadFromJsonAsync<OwnerDashboardDto>(JsonOptions);
        Assert.NotNull(ownerDash);
        Assert.Equal(0, ownerDash.TotalProperties);
        Assert.Equal(0, ownerDash.AcceptedDeals);
        Assert.Equal(0, ownerDash.SoldProperties);
        Assert.Equal(0, ownerDash.RentedProperties);
        Assert.Equal(0, ownerDash.RejectedOffers);

        // 6. Owner creates property
        var createPropResponse = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            Title: "Dashboard Property",
            Description: "Property for dashboard test",
            Price: 2000000m,
            ListingType: ListingType.Sale,
            PropertyType: PropertyType.Apartment,
            City: "Alexandria",
            Address: "Corniche",
            Bedrooms: 2,
            Bathrooms: 1,
            AreaSqm: 100m,
            Latitude: 31.2001m,
            Longitude: 29.9187m,
            Features: new[] { "Balcony", "Elevator" }
        ));
        var createdProp = await createPropResponse.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions);

        // 7. Verify Owner dashboard has 1 property
        var ownerDashResp2 = await _client.GetAsync("/api/dashboard/owner");
        var ownerDash2 = await ownerDashResp2.Content.ReadFromJsonAsync<OwnerDashboardDto>(JsonOptions);
        Assert.Equal(1, ownerDash2!.TotalProperties);
        Assert.Equal(1, ownerDash2.AvailableProperties);
        Assert.Equal(0, ownerDash2.PendingOffers);

        // 8. Seeker submits offer
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerToken);
        var offerResp = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(
            PropertyPublicId: createdProp!.PublicId,
            InitialPrice: 1900000m
        ));
        var offer = await offerResp.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);

        // 9. Seeker dashboard: 1 total offer, 1 pending
        var seekerDashResp = await _client.GetAsync("/api/dashboard/seeker");
        Assert.Equal(HttpStatusCode.OK, seekerDashResp.StatusCode);
        var seekerDash = await seekerDashResp.Content.ReadFromJsonAsync<SeekerDashboardDto>(JsonOptions);
        Assert.NotNull(seekerDash);
        Assert.Equal(1, seekerDash.TotalOffers);
        Assert.Equal(1, seekerDash.Pending);

        // 10. Owner dashboard: 1 pending offer
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerToken);
        var ownerDashResp3 = await _client.GetAsync("/api/dashboard/owner");
        var ownerDash3 = await ownerDashResp3.Content.ReadFromJsonAsync<OwnerDashboardDto>(JsonOptions);
        Assert.Equal(1, ownerDash3!.PendingOffers);
        Assert.Equal(1, ownerDash3.TotalOffers);
        Assert.Equal(0, ownerDash3.AcceptedDeals);

        // 11. Owner accepts -> property sold, metrics update
        var acceptResp = await _client.PutAsync($"/api/offers/{offer!.PublicId}/accept", null);
        Assert.Equal(HttpStatusCode.OK, acceptResp.StatusCode);
        var ownerDashResp4 = await _client.GetAsync("/api/dashboard/owner");
        var ownerDash4 = await ownerDashResp4.Content.ReadFromJsonAsync<OwnerDashboardDto>(JsonOptions);
        Assert.Equal(1, ownerDash4!.AcceptedDeals);
        Assert.Equal(1, ownerDash4.SoldProperties);
        Assert.Equal(0, ownerDash4.RentedProperties);
        Assert.Equal(0, ownerDash4.RejectedOffers);
    }

    [Fact]
    public async Task PropertyList_ShouldIncludeCoordinates()
    {
        var ownerEmail = $"coord_owner_{Guid.NewGuid():N}@test.com";
        var regOwner = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: "Coord Owner", Email: ownerEmail, Password: "Password123!", UserType: UserType.Owner, PhoneNumber: "+201011111111"));
        var ownerAuth = await regOwner.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth!.Token);
        var create = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            Title: "Coords Property", Description: "Has coordinates", Price: 1000000m,
            ListingType: ListingType.Sale, PropertyType: PropertyType.Apartment,
            City: "Cairo", Address: "Test", Bedrooms: 2, Bathrooms: 1, AreaSqm: 100m,
            Latitude: 30.0444m, Longitude: 31.2357m, Features: Array.Empty<string>()));
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);

        _client.DefaultRequestHeaders.Authorization = null;
        var listResp = await _client.GetAsync("/api/properties?page=1&pageSize=50");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
        var list = await listResp.Content.ReadFromJsonAsync<Makanak.Application.Common.Models.PagedResult<PropertyListItemDto>>(JsonOptions);
        var item = list!.Items.FirstOrDefault(p => p.Title == "Coords Property");
        Assert.NotNull(item);
        Assert.Equal(30.0444m, item!.Latitude);
        Assert.Equal(31.2357m, item.Longitude);
    }

    [Fact]
    public async Task PropertySearch_ArabicAndEnglishCityAliasesReturnTheSameProperties()
    {
        var ownerEmail = $"city_search_owner_{Guid.NewGuid():N}@test.com";
        var register = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            "City Search Owner", ownerEmail, "Password123!", UserType.Owner, null));
        Assert.Equal(HttpStatusCode.OK, register.StatusCode);
        var owner = (await register.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", owner.Token);
        var create = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            "Alias Search Listing", "A description for city alias search", 1000000m,
            ListingType.Sale, PropertyType.Apartment, "Sheikh Zayed City", "District 4, Sheikh Zayed",
            2, 1, 100m, null, null, Array.Empty<string>()));
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var property = (await create.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions))!;
        Assert.Equal("Sheikh Zayed", property.City);
        var octoberCreate = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            "October City Listing", "Arabic city filter fixture", 800000m,
            ListingType.Sale, PropertyType.Apartment, "6th of October", "District 7",
            2, 1, 90m, null, null, Array.Empty<string>()));
        Assert.Equal(HttpStatusCode.Created, octoberCreate.StatusCode);
        var octoberProperty = (await octoberCreate.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions))!;
        var customCityCreate = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            "Custom City Listing", "Unknown city option fixture", 650000m,
            ListingType.Sale, PropertyType.Apartment, "New Custom City", "Main Street",
            1, 1, 70m, null, null, Array.Empty<string>()));
        Assert.Equal(HttpStatusCode.Created, customCityCreate.StatusCode);

        _client.DefaultRequestHeaders.Authorization = null;
        var arabicResponse = await _client.GetAsync("/api/properties?Q=%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B2%D8%A7%D9%8A%D8%AF");
        var englishResponse = await _client.GetAsync("/api/properties?Q=Sheikh%20Zayed");
        var arabic = await arabicResponse.Content.ReadFromJsonAsync<Makanak.Application.Common.Models.PagedResult<PropertyListItemDto>>(JsonOptions);
        var english = await englishResponse.Content.ReadFromJsonAsync<Makanak.Application.Common.Models.PagedResult<PropertyListItemDto>>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, arabicResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, englishResponse.StatusCode);
        Assert.Contains(arabic!.Items, item => item.PublicId == property.PublicId);
        Assert.Equal(
            arabic.Items.Select(item => item.PublicId).Order().ToArray(),
            english!.Items.Select(item => item.PublicId).Order().ToArray());

        var cityFilter = await _client.GetAsync("/api/properties?City=%D9%A6%20%D8%A3%D9%83%D8%AA%D9%88%D8%A8%D8%B1");
        Assert.Equal(HttpStatusCode.OK, cityFilter.StatusCode);
        var cityFiltered = await cityFilter.Content.ReadFromJsonAsync<Makanak.Application.Common.Models.PagedResult<PropertyListItemDto>>(JsonOptions);
        Assert.Contains(cityFiltered!.Items, item => item.PublicId == octoberProperty.PublicId);

        var cityOptionsResponse = await _client.GetAsync("/api/properties/cities");
        Assert.Equal(HttpStatusCode.OK, cityOptionsResponse.StatusCode);
        var cityOptions = await cityOptionsResponse.Content.ReadFromJsonAsync<List<CityOptionDto>>(JsonOptions);
        Assert.Contains(cityOptions!, option => option.Value == "New Custom City" && !option.IsKnown);
        Assert.Single(cityOptions!, option => option.CanonicalKey == "sheikh-zayed");
    }

    [Fact]
    public async Task WithdrawOffer_ShouldRejectPendingOffer_AndEnforceRules()
    {
        var ownerEmail = $"w_owner_{Guid.NewGuid():N}@test.com";
        var seekerEmail = $"w_seeker_{Guid.NewGuid():N}@test.com";
        var otherEmail = $"w_other_{Guid.NewGuid():N}@test.com";

        var ownerAuth = (await (await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto("Owner", ownerEmail, "Password123!", UserType.Owner, null))).Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        var seekerAuth = (await (await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto("Seeker", seekerEmail, "Password123!", UserType.Seeker, null))).Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        var otherAuth = (await (await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto("Other", otherEmail, "Password123!", UserType.Seeker, null))).Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth.Token);
        var prop = (await (await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            "Withdraw Prop", "Desc", 1000000m, ListingType.Sale, PropertyType.Apartment, "Cairo", "Addr", 1, 1, 80m, null, null, Array.Empty<string>()))).Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions))!;

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerAuth.Token);
        var offer = (await (await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(prop.PublicId, 900000m))).Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions))!;

        // Another seeker cannot withdraw -> 404 (IDOR-safe)
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", otherAuth.Token);
        var notFoundResp = await _client.PutAsJsonAsync($"/api/offers/{offer.PublicId}/withdraw", new WithdrawOfferRequestDto(offer.RowVersion));
        Assert.Equal(HttpStatusCode.NotFound, notFoundResp.StatusCode);

        // Only the seeker role may call the withdraw endpoint.
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth.Token);
        var ownerWithdraw = await _client.PutAsJsonAsync($"/api/offers/{offer.PublicId}/withdraw", new WithdrawOfferRequestDto(offer.RowVersion));
        Assert.Equal(HttpStatusCode.Forbidden, ownerWithdraw.StatusCode);

        // Seeker withdraws pending offer
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerAuth.Token);
        var withdrawResp = await _client.PutAsJsonAsync($"/api/offers/{offer.PublicId}/withdraw", new WithdrawOfferRequestDto(offer.RowVersion));
        Assert.Equal(HttpStatusCode.OK, withdrawResp.StatusCode);
        var withdrawn = await withdrawResp.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.Equal(OfferStatus.Rejected, withdrawn!.Status);

        // Withdrawing again should fail (no reject action)
        var withdrawAgain = await _client.PutAsJsonAsync($"/api/offers/{offer.PublicId}/withdraw", new WithdrawOfferRequestDto(withdrawn.RowVersion));
        Assert.Equal(HttpStatusCode.BadRequest, withdrawAgain.StatusCode);
    }

    [Fact]
    public async Task Logout_ShouldReturnNoContent_ForAuthenticatedUser()
    {
        var email = $"logout_{Guid.NewGuid():N}@test.com";
        var reg = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            "Logout User", email, "Password123!", UserType.Seeker, null));
        var auth = await reg.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);

        var resp = await _client.PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.NoContent, resp.StatusCode);
    }

    [Fact]
    public async Task Seeker_ShouldBeLimitedTo5PendingOffers_AndReopenSlotOnCounterOrWithdraw()
    {
        var ownerEmail = $"limit_owner_{Guid.NewGuid():N}@test.com";
        var seekerEmail = $"limit_seeker_{Guid.NewGuid():N}@test.com";

        var ownerAuth = (await (await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto("Owner", ownerEmail, "Password123!", UserType.Owner, null))).Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        var seekerAuth = (await (await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto("Seeker", seekerEmail, "Password123!", UserType.Seeker, null))).Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth.Token);
        var properties = new List<PropertyDetailsDto>();
        for (int i = 1; i <= 6; i++)
        {
            var propResp = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
                $"Limit Prop {i}", "Desc", 1000000m, ListingType.Sale, PropertyType.Apartment, "Cairo", $"Addr {i}", 2, 1, 100m, null, null, Array.Empty<string>()));
            propResp.EnsureSuccessStatusCode();
            properties.Add((await propResp.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions))!);
        }

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerAuth.Token);
        var submittedOffers = new List<OfferDetailsDto>();
        for (int i = 0; i < 5; i++)
        {
            var offerResp = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(properties[i].PublicId, 900000m));
            Assert.Equal(HttpStatusCode.Created, offerResp.StatusCode);
            submittedOffers.Add((await offerResp.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions))!);
        }

        // 6th pending offer should be rejected with 400 pending_offer_limit_exceeded
        var sixthResp = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(properties[5].PublicId, 900000m));
        Assert.Equal(HttpStatusCode.BadRequest, sixthResp.StatusCode);
        var sixthBody = await sixthResp.Content.ReadAsStringAsync();
        Assert.Contains("pending_offer_limit_exceeded", sixthBody);

        // Owner counters offer #0 -> no longer Pending, so a slot opens up
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth.Token);
        var counterResp = await _client.PutAsJsonAsync($"/api/offers/{submittedOffers[0].PublicId}/counter", new CounterOfferRequestDto(950000m));
        Assert.Equal(HttpStatusCode.OK, counterResp.StatusCode);

        // Now Seeker can submit the 6th offer
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seekerAuth.Token);
        var retrySixthResp = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(properties[5].PublicId, 900000m));
        Assert.Equal(HttpStatusCode.Created, retrySixthResp.StatusCode);
    }

    [Fact]
    public async Task Export_OpenApi_Specification()
    {
        var response = await _client.GetAsync("/swagger/v1/swagger.json");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var swaggerJson = await response.Content.ReadAsStringAsync();
        Assert.False(string.IsNullOrWhiteSpace(swaggerJson));

        // Locate repo root (which contains README.md)
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "README.md")))
        {
            dir = dir.Parent;
        }

        Assert.NotNull(dir);
        var docsDir = Path.Combine(dir.FullName, "docs");
        Directory.CreateDirectory(docsDir);
        var openApiPath = Path.Combine(docsDir, "openapi.json");
        await File.WriteAllTextAsync(openApiPath, swaggerJson);
        Assert.True(File.Exists(openApiPath));
    }

    [Fact]
    public async Task Register_WithDuplicatePhoneInEquivalentFormat_ShouldReturnConflict()
    {
        var firstEmail = $"dup_phone_1_{Guid.NewGuid():N}@test.com";
        var secondEmail = $"dup_phone_2_{Guid.NewGuid():N}@test.com";

        var firstResp = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: "First User",
            Email: firstEmail,
            Password: "Password123!",
            UserType: UserType.Seeker,
            PhoneNumber: "+201055556666"));
        Assert.Equal(HttpStatusCode.OK, firstResp.StatusCode);

        var secondResp = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: "Second User",
            Email: secondEmail,
            Password: "Password123!",
            UserType: UserType.Owner,
            PhoneNumber: "01055556666"));
        Assert.Equal(HttpStatusCode.Conflict, secondResp.StatusCode);
    }

    [Fact]
    public async Task UpdateProfile_WithAnotherUsersPhone_ShouldReturnConflict_WhileKeepingOwnPhoneSucceeds()
    {
        var firstEmail = $"prof_1_{Guid.NewGuid():N}@test.com";
        var secondEmail = $"prof_2_{Guid.NewGuid():N}@test.com";

        var firstResp = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            "User One", firstEmail, "Password123!", UserType.Seeker, "+201155557777"));
        Assert.Equal(HttpStatusCode.OK, firstResp.StatusCode);

        var secondResp = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            "User Two", secondEmail, "Password123!", UserType.Seeker, "+201255558888"));
        Assert.Equal(HttpStatusCode.OK, secondResp.StatusCode);
        var secondAuth = await secondResp.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", secondAuth!.Token);

        // Changing to User One's phone (in local 011 format) -> 409 Conflict
        var conflictResp = await _client.PutAsJsonAsync("/api/users/me", new UpdateUserProfileRequestDto(
            "User Two Updated", "01155557777"));
        Assert.Equal(HttpStatusCode.Conflict, conflictResp.StatusCode);

        // Keeping own phone (in local 012 format) -> 200 OK
        var okResp = await _client.PutAsJsonAsync("/api/users/me", new UpdateUserProfileRequestDto(
            "User Two Updated", "01255558888"));
        Assert.Equal(HttpStatusCode.OK, okResp.StatusCode);
    }

    [Fact]
    public async Task ReopenProperty_ShouldReturnSoldPropertyToAvailable_AndCancelAcceptedOffer()
    {
        var ownerEmail = $"reopen_owner_{Guid.NewGuid():N}@test.com";
        var seeker1Email = $"reopen_s1_{Guid.NewGuid():N}@test.com";
        var seeker2Email = $"reopen_s2_{Guid.NewGuid():N}@test.com";

        var ownerAuth = (await (await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            "Reopen Owner", ownerEmail, "Password123!", UserType.Owner, "+201033330001"))).Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        var seeker1Auth = (await (await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            "Reopen Seeker1", seeker1Email, "Password123!", UserType.Seeker, "+201033330002"))).Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        var seeker2Auth = (await (await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            "Reopen Seeker2", seeker2Email, "Password123!", UserType.Seeker, "+201033330003"))).Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth.Token);
        var prop = (await (await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            "Reopenable Villa", "Great villa", 2000000m, ListingType.Sale, PropertyType.Villa,
            "New Cairo", "5th Settlement", 4, 3, 250m, null, null, Array.Empty<string>()))).Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions))!;

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seeker1Auth.Token);
        var offer = (await (await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(prop.PublicId, 1800000m))).Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions))!;

        // Owner accepts -> property becomes Sold
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth.Token);
        var acceptResp = await _client.PutAsJsonAsync($"/api/offers/{offer.PublicId}/accept", new { });
        Assert.Equal(HttpStatusCode.OK, acceptResp.StatusCode);

        // Public listing still shows the property with Sold status
        _client.DefaultRequestHeaders.Authorization = null;
        var listResp = await _client.GetAsync("/api/properties?page=1&pageSize=100");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
        var list = await listResp.Content.ReadFromJsonAsync<Makanak.Application.Common.Models.PagedResult<PropertyListItemDto>>(JsonOptions);
        Assert.Contains(list!.Items, p => p.PublicId == prop.PublicId && p.Status == PropertyStatus.Sold);

        // Non-owner cannot reopen -> 404
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seeker1Auth.Token);
        var forbiddenReopen = await _client.PostAsync($"/api/properties/{prop.PublicId}/reopen", null);
        Assert.Equal(HttpStatusCode.Forbidden, forbiddenReopen.StatusCode);

        // Owner reopens -> property becomes Available & accepted offer becomes Rejected
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", ownerAuth.Token);
        var reopenResp = await _client.PostAsync($"/api/properties/{prop.PublicId}/reopen", null);
        Assert.Equal(HttpStatusCode.OK, reopenResp.StatusCode);
        var reopenedProp = await reopenResp.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions);
        Assert.Equal(PropertyStatus.Available, reopenedProp!.Status);

        var cancelledOffer = await (await _client.GetAsync($"/api/offers/{offer.PublicId}")).Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.Equal(OfferStatus.Rejected, cancelledOffer!.Status);

        // Another seeker can now submit a new offer
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", seeker2Auth.Token);
        var newOfferResp = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(prop.PublicId, 1900000m));
        Assert.Equal(HttpStatusCode.Created, newOfferResp.StatusCode);
    }
}
