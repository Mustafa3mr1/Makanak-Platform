using System.Text.Json;
using System.Text.Json.Serialization;
using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.OpenApi;
using Makanak.Application.Common.Interfaces;
using Makanak.Application.Services;
using Makanak.Application.Validators;
using Makanak.Domain.Exceptions;
using Makanak.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// Add Controllers with camelCase & String Enum serialization
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

// Register FluentValidation & Application Services
builder.Services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();
builder.Services.AddScoped<INegotiationService, NegotiationService>();
builder.Services.AddScoped<IPropertyService, PropertyService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IAdminService, AdminService>();

// Add Clean Architecture Infrastructure (EF Core SqlServer, Identity, JWT, Repositories, Services)
builder.Services.AddInfrastructure(builder.Configuration);

// Add Swagger Documentation with Bearer Token Support & String Enums
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Makanak API",
        Version = "v1",
        Description = "Makanak Real Estate & Offer Negotiation Platform API"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Example: \"Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT"
    });

    options.AddSecurityRequirement(_ => new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecuritySchemeReference("Bearer"),
            new List<string>()
        }
    });
});

// Configure CORS: named "Frontend" policy from config with fallback defaults
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[] { "http://localhost:5173", "http://localhost:3000" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

var app = builder.Build();

// Global RFC 7807 Exception Handler Middleware with machine-readable 'code'
app.UseExceptionHandler(errorApp =>
{
    errorApp.UseCors("Frontend");
    errorApp.Run(async context =>
    {
        var exceptionFeature = context.Features.Get<IExceptionHandlerFeature>();
        var exception = exceptionFeature?.Error;

        var (statusCode, title, code) = exception switch
        {
            ValidationException => (StatusCodes.Status400BadRequest, "Validation Failed", "validation_failed"),
            NotFoundException => (StatusCodes.Status404NotFound, "Resource Not Found", "not_found"),
            KeyNotFoundException => (StatusCodes.Status404NotFound, "Resource Not Found", "not_found"),
            PropertyUnavailableException => (StatusCodes.Status400BadRequest, "Property Unavailable", "property_not_available"),
            NegotiationLimitExceededException => (StatusCodes.Status400BadRequest, "Negotiation Limit Exceeded", "negotiation_limit_exceeded"),
            InvalidStateTransitionException => (StatusCodes.Status400BadRequest, "Invalid State Transition", "invalid_state_transition"),
            DuplicateActiveOfferException => (StatusCodes.Status400BadRequest, "Duplicate Active Offer", "duplicate_active_offer"),
            DuplicatePhoneNumberException => (StatusCodes.Status409Conflict, "Duplicate Phone Number", "duplicate_phone_number"),
            DuplicateEmailException => (StatusCodes.Status409Conflict, "Duplicate Email", "duplicate_email"),
            OwnPropertyOfferException => (StatusCodes.Status400BadRequest, "Own Property Offer", "own_property_offer"),
            ForbiddenActionException => (StatusCodes.Status400BadRequest, "Forbidden Action", "forbidden_action"),
            ConcurrencyConflictException => (StatusCodes.Status409Conflict, "Concurrency Conflict", "concurrency_conflict"),
            DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, "Concurrency Conflict", "concurrency_conflict"),
            AuthException => (StatusCodes.Status401Unauthorized, "Authentication Failed", "unauthorized"),
            UnauthorizedAccessException => (StatusCodes.Status401Unauthorized, "Unauthorized Access", "unauthorized"),
            DomainException de => (StatusCodes.Status400BadRequest, "Domain Business Rule Violation", de.Code),
            _ => (StatusCodes.Status500InternalServerError, "An unexpected server error occurred", "server_error")
        };

        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/problem+json";

        object problemResponse;

        if (exception is ValidationException ve)
        {
            var errors = ve.Errors
                .GroupBy(e => JsonNamingPolicy.CamelCase.ConvertName(e.PropertyName))
                .ToDictionary(
                    g => g.Key,
                    g => g.Select(e => e.ErrorMessage).ToArray()
                );

            problemResponse = new
            {
                type = $"https://httpstatuses.io/{statusCode}",
                title,
                status = statusCode,
                detail = "One or more validation errors occurred.",
                instance = context.Request.Path.Value,
                code,
                errors
            };
        }
        else
        {
            problemResponse = new
            {
                type = $"https://httpstatuses.io/{statusCode}",
                title,
                status = statusCode,
                detail = BuildDetail(exception),
                instance = context.Request.Path.Value,
                code
            };
        }

        await context.Response.WriteAsJsonAsync(problemResponse);
    });

    // Surface the database error underneath DbUpdateException. Without this, SQL Server
    // constraint failures (NOT NULL, unique index, foreign key) are reduced to
    // "An error occurred while saving the entity changes" with no diagnostic value.
    static string? BuildDetail(Exception? exception)
    {
        if (exception is null)
        {
            return null;
        }

        if (exception is DbUpdateException and not DbUpdateConcurrencyException && exception.InnerException is { } inner)
        {
            return $"{exception.Message} Inner error: {inner.Message}";
        }

        return exception.Message;
    }
});

// Configure Swagger UI: always in Development/Testing, and in Production when explicitly enabled.
var enableSwagger = app.Environment.IsDevelopment()
    || app.Environment.IsEnvironment("Testing")
    || app.Configuration.GetValue<bool>("EnableSwagger");

if (enableSwagger)
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Makanak API v1");
        c.RoutePrefix = "swagger"; // Swagger UI served at /swagger so SPA is served at /
    });
}

// Bring the deployed database schema in line with the EF Core model before serving requests.
// This is what makes "works locally, fails on the host" insert errors impossible: the schema is
// migrated and any structural drift (for example a legacy NOT NULL column that the model no longer
// maps, which SQL Server rejects on every INSERT) is repaired. Both steps are idempotent.
var initializeDatabase = !EF.IsDesignTime
    && app.Configuration.GetValue<bool>("Database:InitializeOnStartup", true);

if (initializeDatabase)
{
    using var schemaScope = app.Services.CreateScope();
    var schemaDbContext = schemaScope.ServiceProvider.GetRequiredService<Makanak.Infrastructure.Data.ApplicationDbContext>();
    var schemaLogger = schemaScope.ServiceProvider
        .GetRequiredService<ILoggerFactory>()
        .CreateLogger("Makanak.DatabaseSchema");

    await Makanak.Infrastructure.Data.Schema.DatabaseSchemaInitializer.InitializeAsync(
        schemaDbContext,
        schemaLogger,
        Makanak.Infrastructure.Data.Schema.DatabaseStartupOptions.FromConfiguration(app.Configuration));
}

// Seed reference data when explicitly enabled. DevDataSeeder is idempotent, so it
// only creates roles, the default admin, and sample data when the database is empty.
// Testing is excluded so integration tests fully control their own data.
var seedDatabase = !EF.IsDesignTime
    && app.Configuration.GetValue<bool>("SeedDatabaseOnStartup")
    && !app.Environment.IsEnvironment("Testing");

if (seedDatabase)
{
    using var scope = app.Services.CreateScope();
    var dbContext = scope.ServiceProvider.GetRequiredService<Makanak.Infrastructure.Data.ApplicationDbContext>();
    var userManager = scope.ServiceProvider.GetRequiredService<Microsoft.AspNetCore.Identity.UserManager<Makanak.Domain.Entities.ApplicationUser>>();
    var roleManager = scope.ServiceProvider.GetRequiredService<Microsoft.AspNetCore.Identity.RoleManager<Microsoft.AspNetCore.Identity.IdentityRole<long>>>();
    await Makanak.Infrastructure.Data.DevDataSeeder.SeedAsync(dbContext, userManager, roleManager);
}

// Ensure the web root and uploads directory exist before static files are served so
// property image uploads never fail on a fresh deployment. When wwwroot is absent,
// WebRootPath is null and the static-file middleware would otherwise use a NullFileProvider.
var webRootPath = app.Environment.WebRootPath
    ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");

// PhysicalFileProvider requires the root directory to exist before construction.
Directory.CreateDirectory(webRootPath);

if (string.IsNullOrWhiteSpace(app.Environment.WebRootPath))
{
    app.Environment.WebRootPath = webRootPath;
    app.Environment.WebRootFileProvider = new PhysicalFileProvider(webRootPath);
}

Directory.CreateDirectory(Path.Combine(webRootPath, "uploads"));

app.UseHttpsRedirection();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseCors("Frontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.Map("/api/{**slug}", (HttpContext ctx) => Results.Json(new
{
    type = "https://httpstatuses.io/404",
    title = "Resource Not Found",
    status = StatusCodes.Status404NotFound,
    detail = $"API endpoint '{ctx.Request.Path}' was not found.",
    instance = ctx.Request.Path.Value,
    code = "not_found"
}, statusCode: StatusCodes.Status404NotFound, contentType: "application/problem+json"));
app.MapFallbackToFile("index.html");

app.Run();


// Expose Program class for WebApplicationFactory in integration tests
public partial class Program { }
