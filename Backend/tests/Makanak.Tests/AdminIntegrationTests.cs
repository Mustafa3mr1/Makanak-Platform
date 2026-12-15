using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Makanak.Application.Common.Models;
using Makanak.Application.DTOs.Admin;
using Makanak.Application.DTOs.Auth;
using Makanak.Application.DTOs.Offers;
using Makanak.Application.DTOs.Properties;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Infrastructure.Data;
using Makanak.Infrastructure.Identity;
using Xunit;

namespace Makanak.Tests;

public class AdminIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() }
    };

    public AdminIntegrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    private void Authenticate(string? token)
    {
        _client.DefaultRequestHeaders.Authorization = token is null
            ? null
            : new AuthenticationHeaderValue("Bearer", token);
    }

    private async Task<(string Token, Guid PublicId)> CreateAdminAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var jwt = scope.ServiceProvider.GetRequiredService<JwtTokenService>();

        var email = $"admin_{Guid.NewGuid():N}@test.com";
        var user = ApplicationUser.Create(email, "Admin Test", UserType.Admin);
        var result = await userManager.CreateAsync(user, "Admin@12345");
        Assert.True(result.Succeeded, string.Join("; ", result.Errors.Select(e => e.Description)));

        var (token, _) = jwt.GenerateToken(user);
        return (token, user.PublicId);
    }

    private async Task<AuthResponseDto> RegisterAsync(UserType userType)
    {
        var email = $"{userType.ToString().ToLower()}_{Guid.NewGuid():N}@test.com";
        var response = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto(
            FullName: $"{userType} Test",
            Email: email,
            Password: "Password123!",
            UserType: userType,
            PhoneNumber: null));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        Assert.NotNull(auth);
        return auth!;
    }

    private async Task<PropertyDetailsDto> CreatePropertyAsync(string ownerToken)
    {
        Authenticate(ownerToken);
        var response = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            Title: "Admin Test Property",
            Description: "Created for admin moderation tests",
            Price: 1500000m,
            ListingType: ListingType.Sale,
            PropertyType: PropertyType.Apartment,
            City: "Cairo",
            Address: "Admin Test Address",
            Bedrooms: 2,
            Bathrooms: 1,
            AreaSqm: 90m,
            Latitude: null,
            Longitude: null,
            Features: Array.Empty<string>()));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var property = await response.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions);
        Assert.NotNull(property);
        return property!;
    }

    [Fact]
    public async Task AdminEndpoints_Return401_WhenUnauthenticated()
    {
        Authenticate(null);
        var unknownId = Guid.NewGuid();

        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/admin/dashboard")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/admin/properties")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/admin/offers")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.PutAsync($"/api/admin/users/{unknownId}/toggle-status", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.PutAsync($"/api/admin/properties/{unknownId}/toggle-visibility", null)).StatusCode);
    }

    [Fact]
    public async Task AdminEndpoints_Return403_ForSeekerAndOwner()
    {
        var unknownId = Guid.NewGuid();

        foreach (var role in new[] { UserType.Seeker, UserType.Owner })
        {
            var auth = await RegisterAsync(role);
            Authenticate(auth.Token);

            Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetAsync("/api/admin/dashboard")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetAsync("/api/admin/users")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetAsync("/api/admin/properties")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetAsync("/api/admin/offers")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await _client.PutAsync($"/api/admin/users/{unknownId}/toggle-status", null)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await _client.PutAsync($"/api/admin/properties/{unknownId}/toggle-visibility", null)).StatusCode);
        }
    }

    [Fact]
    public async Task AdminEndpoints_Return200_ForAdminRole()
    {
        var (adminToken, _) = await CreateAdminAsync();
        Authenticate(adminToken);

        var dashboardResponse = await _client.GetAsync("/api/admin/dashboard");
        Assert.Equal(HttpStatusCode.OK, dashboardResponse.StatusCode);
        var stats = await dashboardResponse.Content.ReadFromJsonAsync<AdminDashboardStatsDto>(JsonOptions);
        Assert.NotNull(stats);
        Assert.True(stats!.TotalUsers >= 1);

        var usersResponse = await _client.GetAsync("/api/admin/users?page=1&pageSize=10");
        Assert.Equal(HttpStatusCode.OK, usersResponse.StatusCode);
        var users = await usersResponse.Content.ReadFromJsonAsync<PagedResult<AdminUserItemDto>>(JsonOptions);
        Assert.NotNull(users);
        Assert.NotEmpty(users!.Items);

        var propertiesResponse = await _client.GetAsync("/api/admin/properties?page=1&pageSize=10");
        Assert.Equal(HttpStatusCode.OK, propertiesResponse.StatusCode);
        Assert.NotNull(await propertiesResponse.Content.ReadFromJsonAsync<PagedResult<AdminPropertyItemDto>>(JsonOptions));

        var offersResponse = await _client.GetAsync("/api/admin/offers?page=1&pageSize=10");
        Assert.Equal(HttpStatusCode.OK, offersResponse.StatusCode);
        Assert.NotNull(await offersResponse.Content.ReadFromJsonAsync<PagedResult<AdminOfferAuditItemDto>>(JsonOptions));
    }

    [Fact]
    public async Task Admin_SuspensionImmediatelyBlocksExistingSessionAndHidesOwnersListings()
    {
        var (adminToken, _) = await CreateAdminAsync();
        var ownerAuth = await RegisterAsync(UserType.Owner);
        var seekerAuth = await RegisterAsync(UserType.Seeker);
        var property = await CreatePropertyAsync(ownerAuth.Token);
        var otherProperty = await CreatePropertyAsync(ownerAuth.Token);

        Authenticate(seekerAuth.Token);
        var initialOfferResponse = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(property.PublicId, 750000m));
        Assert.Equal(HttpStatusCode.Created, initialOfferResponse.StatusCode);
        var initialOffer = await initialOfferResponse.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.NotNull(initialOffer);
        Authenticate(ownerAuth.Token);
        Assert.Equal(HttpStatusCode.OK, (await _client.PutAsJsonAsync($"/api/offers/{initialOffer!.PublicId}/counter", new CounterOfferRequestDto(800000m))).StatusCode);

        Authenticate(adminToken);
        var suspendResponse = await _client.PutAsync($"/api/admin/users/{ownerAuth.User.PublicId}/toggle-status", null);
        Assert.Equal(HttpStatusCode.OK, suspendResponse.StatusCode);
        var suspended = await suspendResponse.Content.ReadFromJsonAsync<AdminUserItemDto>(JsonOptions);
        Assert.NotNull(suspended);
        Assert.False(suspended!.IsActive);

        Authenticate(ownerAuth.Token);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/properties/mine")).StatusCode);

        Authenticate(null);
        var publicListings = await _client.GetFromJsonAsync<PagedResult<PropertyListItemDto>>("/api/properties", JsonOptions);
        Assert.NotNull(publicListings);
        Assert.DoesNotContain(publicListings!.Items, item => item.PublicId == property.PublicId);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/properties/{property.PublicId}")).StatusCode);

        Authenticate(seekerAuth.Token);
        var pausedOffer = await _client.GetFromJsonAsync<OfferDetailsDto>($"/api/offers/{initialOffer.PublicId}", JsonOptions);
        Assert.False(pausedOffer!.Property.IsCounterpartyActive);
        Assert.DoesNotContain("accept", pausedOffer.AllowedActions);
        Assert.Equal(HttpStatusCode.BadRequest, (await _client.PutAsync($"/api/offers/{initialOffer.PublicId}/accept", null)).StatusCode);
        var offerResponse = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(otherProperty.PublicId, 750000m));
        Assert.Equal(HttpStatusCode.BadRequest, offerResponse.StatusCode);

        var loginResponse = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequestDto(
            ownerAuth.User.Email, "Password123!"));
        Assert.Equal(HttpStatusCode.Unauthorized, loginResponse.StatusCode);

        Authenticate(adminToken);
        var reactivateResponse = await _client.PutAsync($"/api/admin/users/{ownerAuth.User.PublicId}/toggle-status", null);
        Assert.Equal(HttpStatusCode.OK, reactivateResponse.StatusCode);
        var reactivated = await reactivateResponse.Content.ReadFromJsonAsync<AdminUserItemDto>(JsonOptions);
        Assert.True(reactivated!.IsActive);

        Authenticate(seekerAuth.Token);
        var restoredOffer = await _client.GetFromJsonAsync<OfferDetailsDto>($"/api/offers/{initialOffer.PublicId}", JsonOptions);
        Assert.True(restoredOffer!.Property.IsCounterpartyActive);
        Assert.Contains("accept", restoredOffer.AllowedActions);

        Authenticate(ownerAuth.Token);
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync("/api/properties/mine")).StatusCode);
        Authenticate(null);
        publicListings = await _client.GetFromJsonAsync<PagedResult<PropertyListItemDto>>("/api/properties", JsonOptions);
        Assert.Contains(publicListings!.Items, item => item.PublicId == property.PublicId);
    }

    [Fact]
    public async Task Admin_SuspendingSeekerPausesOwnerActionsUntilReactivation()
    {
        var (adminToken, _) = await CreateAdminAsync();
        var ownerAuth = await RegisterAsync(UserType.Owner);
        var seekerAuth = await RegisterAsync(UserType.Seeker);
        var property = await CreatePropertyAsync(ownerAuth.Token);

        Authenticate(seekerAuth.Token);
        var createOfferResponse = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(property.PublicId, 750000m));
        Assert.Equal(HttpStatusCode.Created, createOfferResponse.StatusCode);
        var offer = await createOfferResponse.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.NotNull(offer);

        Authenticate(adminToken);
        Assert.Equal(HttpStatusCode.OK, (await _client.PutAsync($"/api/admin/users/{seekerAuth.User.PublicId}/toggle-status", null)).StatusCode);

        Authenticate(ownerAuth.Token);
        var pausedOffer = await _client.GetFromJsonAsync<OfferDetailsDto>($"/api/offers/{offer!.PublicId}", JsonOptions);
        Assert.False(pausedOffer!.Property.IsCounterpartyActive);
        Assert.Empty(pausedOffer.AllowedActions);
        Assert.Equal(HttpStatusCode.BadRequest, (await _client.PutAsync($"/api/offers/{offer.PublicId}/accept", null)).StatusCode);

        Authenticate(adminToken);
        Assert.Equal(HttpStatusCode.OK, (await _client.PutAsync($"/api/admin/users/{seekerAuth.User.PublicId}/toggle-status", null)).StatusCode);

        Authenticate(ownerAuth.Token);
        var restoredOffer = await _client.GetFromJsonAsync<OfferDetailsDto>($"/api/offers/{offer.PublicId}", JsonOptions);
        Assert.True(restoredOffer!.Property.IsCounterpartyActive);
        Assert.Contains("accept", restoredOffer.AllowedActions);
    }

    [Fact]
    public async Task Admin_HiddenPropertyIsUnavailablePubliclyAndOffersAreReadOnlyUntilShown()
    {
        var (adminToken, _) = await CreateAdminAsync();
        var ownerAuth = await RegisterAsync(UserType.Owner);
        var seekerAuth = await RegisterAsync(UserType.Seeker);
        var property = await CreatePropertyAsync(ownerAuth.Token);

        Authenticate(seekerAuth.Token);
        var offerResponse = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(property.PublicId, 750000m));
        Assert.Equal(HttpStatusCode.Created, offerResponse.StatusCode);
        var offer = await offerResponse.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.NotNull(offer);

        Authenticate(adminToken);
        var hideResponse = await _client.PutAsync($"/api/admin/properties/{property.PublicId}/toggle-visibility", null);
        Assert.Equal(HttpStatusCode.OK, hideResponse.StatusCode);
        var hidden = await hideResponse.Content.ReadFromJsonAsync<AdminPropertyItemDto>(JsonOptions);
        Assert.True(hidden!.IsHidden);

        var adminProperties = await _client.GetFromJsonAsync<PagedResult<AdminPropertyItemDto>>("/api/admin/properties", JsonOptions);
        Assert.Contains(adminProperties!.Items, item => item.PublicId == property.PublicId && item.IsHidden);
        var adminPropertyDetails = await _client.GetFromJsonAsync<PropertyDetailsDto>($"/api/properties/{property.PublicId}", JsonOptions);
        Assert.True(adminPropertyDetails!.IsHidden);

        Authenticate(ownerAuth.Token);
        var ownerProperties = await _client.GetFromJsonAsync<PagedResult<PropertyListItemDto>>("/api/properties/mine", JsonOptions);
        Assert.Contains(ownerProperties!.Items, item => item.PublicId == property.PublicId && item.IsHidden);

        Authenticate(null);
        var publicProperties = await _client.GetFromJsonAsync<PagedResult<PropertyListItemDto>>("/api/properties", JsonOptions);
        Assert.DoesNotContain(publicProperties!.Items, item => item.PublicId == property.PublicId);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/properties/{property.PublicId}")).StatusCode);

        Authenticate(seekerAuth.Token);
        var hiddenOffer = await _client.GetFromJsonAsync<OfferDetailsDto>($"/api/offers/{offer!.PublicId}", JsonOptions);
        Assert.NotNull(hiddenOffer);
        Assert.True(hiddenOffer!.Property.IsHidden);
        Assert.Empty(hiddenOffer.AllowedActions);
        Assert.Equal(HttpStatusCode.BadRequest, (await _client.PutAsync($"/api/offers/{offer.PublicId}/accept", null)).StatusCode);

        Authenticate(adminToken);
        var showResponse = await _client.PutAsync($"/api/admin/properties/{property.PublicId}/toggle-visibility", null);
        Assert.Equal(HttpStatusCode.OK, showResponse.StatusCode);
        var shown = await showResponse.Content.ReadFromJsonAsync<AdminPropertyItemDto>(JsonOptions);
        Assert.False(shown!.IsHidden);

        Authenticate(null);
        publicProperties = await _client.GetFromJsonAsync<PagedResult<PropertyListItemDto>>("/api/properties", JsonOptions);
        Assert.Contains(publicProperties!.Items, item => item.PublicId == property.PublicId);
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync($"/api/properties/{property.PublicId}")).StatusCode);

        Authenticate(seekerAuth.Token);
        var restoredOffer = await _client.GetFromJsonAsync<OfferDetailsDto>($"/api/offers/{offer.PublicId}", JsonOptions);
        Assert.NotNull(restoredOffer);
        Assert.False(restoredOffer!.Property.IsHidden);
        Assert.Contains("reject", restoredOffer.AllowedActions);
    }

    [Fact]
    public async Task Admin_CannotModifyOffersThroughNegotiationEndpoints()
    {
        var (adminToken, _) = await CreateAdminAsync();
        var ownerAuth = await RegisterAsync(UserType.Owner);
        var seekerAuth = await RegisterAsync(UserType.Seeker);
        var property = await CreatePropertyAsync(ownerAuth.Token);

        Authenticate(seekerAuth.Token);
        var offerResponse = await _client.PostAsJsonAsync("/api/offers", new CreateOfferRequestDto(property.PublicId, 750000m));
        Assert.Equal(HttpStatusCode.Created, offerResponse.StatusCode);
        var offer = await offerResponse.Content.ReadFromJsonAsync<OfferDetailsDto>(JsonOptions);
        Assert.NotNull(offer);

        Authenticate(adminToken);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.PutAsJsonAsync($"/api/offers/{offer!.PublicId}/counter", new CounterOfferRequestDto(800000m))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.PutAsync($"/api/offers/{offer.PublicId}/accept", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.PostAsync($"/api/offers/{offer.PublicId}/accept", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.PutAsync($"/api/offers/{offer.PublicId}/reject", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.PutAsync($"/api/offers/{offer.PublicId}/withdraw", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.PutAsJsonAsync($"/api/offers/{offer.PublicId}/handoff", new OfferHandoffRequestDto("Saturday 10:00", true, "01000000000", null))).StatusCode);

        Authenticate(seekerAuth.Token);
        var unchangedOffer = await _client.GetFromJsonAsync<OfferDetailsDto>($"/api/offers/{offer.PublicId}", JsonOptions);
        Assert.Equal(OfferStatus.Pending, unchangedOffer!.Status);
        Assert.DoesNotContain(unchangedOffer.History, item => item.ActionType != NegotiationActionType.Submitted);
    }

    [Fact]
    public async Task Admin_CannotDeactivateOwnAccount()
    {
        var (adminToken, adminPublicId) = await CreateAdminAsync();
        Authenticate(adminToken);

        var response = await _client.PutAsync($"/api/admin/users/{adminPublicId}/toggle-status", null);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task AdminPropertySearch_ResolvesArabicAndEnglishCityAliases()
    {
        var (adminToken, _) = await CreateAdminAsync();
        var owner = await RegisterAsync(UserType.Owner);
        Authenticate(owner.Token);
        var create = await _client.PostAsJsonAsync("/api/properties", new CreatePropertyRequestDto(
            "Admin Arabic Search Listing", "Admin search description", 1000000m,
            ListingType.Sale, PropertyType.Apartment, "Sheikh Zayed City", "District 4",
            2, 1, 90m, null, null, Array.Empty<string>()));
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var property = (await create.Content.ReadFromJsonAsync<PropertyDetailsDto>(JsonOptions))!;

        Authenticate(adminToken);
        var arabicResponse = await _client.GetAsync("/api/admin/properties?search=%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B2%D8%A7%D9%8A%D8%AF&page=1&pageSize=50");
        var englishResponse = await _client.GetAsync("/api/admin/properties?search=Sheikh%20Zayed&page=1&pageSize=50");
        var arabic = await arabicResponse.Content.ReadFromJsonAsync<PagedResult<AdminPropertyItemDto>>(JsonOptions);
        var english = await englishResponse.Content.ReadFromJsonAsync<PagedResult<AdminPropertyItemDto>>(JsonOptions);

        Assert.Equal(HttpStatusCode.OK, arabicResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, englishResponse.StatusCode);
        Assert.Contains(arabic!.Items, item => item.PublicId == property.PublicId);
        Assert.Equal(
            arabic.Items.Select(item => item.PublicId).Order().ToArray(),
            english!.Items.Select(item => item.PublicId).Order().ToArray());
    }

    [Fact]
    public async Task Admin_ToggleUnknownPublicIds_Return404()
    {
        var (adminToken, _) = await CreateAdminAsync();
        Authenticate(adminToken);
        var unknownId = Guid.NewGuid();

        var userResponse = await _client.PutAsync($"/api/admin/users/{unknownId}/toggle-status", null);
        Assert.Equal(HttpStatusCode.NotFound, userResponse.StatusCode);

        var propertyResponse = await _client.PutAsync($"/api/admin/properties/{unknownId}/toggle-visibility", null);
        Assert.Equal(HttpStatusCode.NotFound, propertyResponse.StatusCode);
    }

    [Fact]
    public async Task DevDataSeeder_SeedsAdminRoleAndDefaultAccount()
    {
        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<long>>>();

        await DevDataSeeder.SeedAsync(context, userManager, roleManager);

        Assert.True(await roleManager.RoleExistsAsync("Admin"));
        var admin = await userManager.FindByEmailAsync("admin@makanak.com");
        Assert.NotNull(admin);
        Assert.Equal(UserType.Admin, admin!.UserType);
        Assert.True(admin.IsActive);
        Assert.True(await userManager.IsInRoleAsync(admin, "Admin"));
    }
}
