using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Makanak.Application.Common.Models;
using Makanak.Application.DTOs.Admin;
using Makanak.Application.DTOs.Auth;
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
    public async Task Admin_CanSuspendUser_AndTogglePropertyVisibility()
    {
        var (adminToken, _) = await CreateAdminAsync();
        var ownerAuth = await RegisterAsync(UserType.Owner);
        var property = await CreatePropertyAsync(ownerAuth.Token);

        Authenticate(adminToken);

        // Hide the property
        var hideResponse = await _client.PutAsync($"/api/admin/properties/{property.PublicId}/toggle-visibility", null);
        Assert.Equal(HttpStatusCode.OK, hideResponse.StatusCode);
        var hidden = await hideResponse.Content.ReadFromJsonAsync<AdminPropertyItemDto>(JsonOptions);
        Assert.NotNull(hidden);
        Assert.True(hidden!.IsHidden);

        // Suspended owner can no longer log in
        var suspendResponse = await _client.PutAsync($"/api/admin/users/{ownerAuth.User.PublicId}/toggle-status", null);
        Assert.Equal(HttpStatusCode.OK, suspendResponse.StatusCode);
        var suspended = await suspendResponse.Content.ReadFromJsonAsync<AdminUserItemDto>(JsonOptions);
        Assert.NotNull(suspended);
        Assert.False(suspended!.IsActive);

        var loginResponse = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequestDto(
            ownerAuth.User.Email, "Password123!"));
        Assert.Equal(HttpStatusCode.Unauthorized, loginResponse.StatusCode);

        // Reactivate so subsequent tests are not affected
        Authenticate(adminToken);
        var reactivateResponse = await _client.PutAsync($"/api/admin/users/{ownerAuth.User.PublicId}/toggle-status", null);
        Assert.Equal(HttpStatusCode.OK, reactivateResponse.StatusCode);
        var reactivated = await reactivateResponse.Content.ReadFromJsonAsync<AdminUserItemDto>(JsonOptions);
        Assert.True(reactivated!.IsActive);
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
