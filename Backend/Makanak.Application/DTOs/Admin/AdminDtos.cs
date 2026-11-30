using Makanak.Domain.Enums;

namespace Makanak.Application.DTOs.Admin;

/// <summary>
/// Platform-wide KPI snapshot for the Admin dashboard.
/// </summary>
public sealed record AdminDashboardStatsDto(
    int TotalUsers,
    int ActiveListings,
    int TotalOffers,
    int CompletedDeals
);

/// <summary>
/// Admin-facing user row. Mirrors the Admin Users screen contract.
/// </summary>
public sealed record AdminUserItemDto(
    Guid PublicId,
    string FullName,
    string Email,
    UserType UserType,
    bool IsActive,
    DateTime CreatedAt
);

/// <summary>
/// Admin-facing property moderation row. Mirrors the Admin Properties screen contract.
/// </summary>
public sealed record AdminPropertyItemDto(
    Guid PublicId,
    string Title,
    string City,
    ListingType ListingType,
    PropertyType PropertyType,
    PropertyStatus Status,
    decimal Price,
    decimal AreaSqm,
    string OwnerName,
    bool IsHidden,
    DateTime CreatedAt
);

/// <summary>
/// Admin-facing offers overview / audit row. Mirrors the Admin Activity screen contract.
/// </summary>
public sealed record AdminOfferAuditItemDto(
    Guid PublicId,
    string Action,
    string ActorName,
    UserType ActorRole,
    string TargetTitle,
    decimal? Price,
    OfferStatus Status,
    DateTime CreatedAt
);
