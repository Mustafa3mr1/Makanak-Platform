using Makanak.Application.Common.Models;
using Makanak.Application.DTOs.Admin;
using Makanak.Domain.Enums;

namespace Makanak.Application.Common.Interfaces;

/// <summary>
/// Administrative operations: platform metrics, user suspension, property
/// moderation, and the offers overview. All identifiers are external Guid PublicIds.
/// </summary>
public interface IAdminService
{
    Task<AdminDashboardStatsDto> GetDashboardStatsAsync(CancellationToken cancellationToken = default);

    Task<PagedResult<AdminUserItemDto>> GetUsersAsync(
        UserType? role,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<AdminUserItemDto> ToggleUserStatusAsync(
        Guid publicId,
        long currentAdminInternalId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<AdminPropertyItemDto>> GetPropertiesAsync(
        PropertyStatus? status,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<AdminPropertyItemDto> TogglePropertyVisibilityAsync(
        Guid publicId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<AdminOfferAuditItemDto>> GetOffersAsync(
        OfferStatus? status,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
}
