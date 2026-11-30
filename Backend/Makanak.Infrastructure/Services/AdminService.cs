using Microsoft.AspNetCore.Identity;
using Makanak.Application.Common.Interfaces;
using Makanak.Application.Common.Models;
using Makanak.Application.DTOs.Admin;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Domain.Exceptions;

namespace Makanak.Infrastructure.Services;

/// <summary>
/// Administrative read models and moderation commands.
/// Guardrails: an administrator can never deactivate their own account, and all
/// external identifiers are Guid PublicIds (internal long Ids never leave the API).
/// </summary>
public sealed class AdminService : IAdminService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly UserManager<ApplicationUser> _userManager;

    public AdminService(IUnitOfWork unitOfWork, UserManager<ApplicationUser> userManager)
    {
        _unitOfWork = unitOfWork;
        _userManager = userManager;
    }

    public async Task<AdminDashboardStatsDto> GetDashboardStatsAsync(CancellationToken cancellationToken = default)
    {
        var totalUsers = await _unitOfWork.Users.CountAsync(cancellationToken);
        var activeListings = await _unitOfWork.Properties.CountActiveListingsAsync(cancellationToken);
        var (totalOffers, completedDeals) = await _unitOfWork.Offers.GetAdminOfferCountsAsync(cancellationToken);

        return new AdminDashboardStatsDto(totalUsers, activeListings, totalOffers, completedDeals);
    }

    public async Task<PagedResult<AdminUserItemDto>> GetUsersAsync(
        UserType? role,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var users = await _unitOfWork.Users.GetPagedUsersAsync(role, search, page, pageSize, cancellationToken);
        var items = users.Items.Select(MapUser).ToList();
        return new PagedResult<AdminUserItemDto>(items, users.TotalCount, users.Page, users.PageSize);
    }

    public async Task<AdminUserItemDto> ToggleUserStatusAsync(
        Guid publicId,
        long currentAdminInternalId,
        CancellationToken cancellationToken = default)
    {
        var user = await _unitOfWork.Users.GetByPublicIdAsync(publicId, cancellationToken)
            ?? throw new NotFoundException($"User '{publicId}' was not found.");

        if (user.Id == currentAdminInternalId)
            throw new ForbiddenActionException("Administrators cannot deactivate their own account.");

        user.SetActiveStatus(!user.IsActive);

        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new DomainException($"Failed to update user status: {errors}", "validation_failed");
        }

        return MapUser(user);
    }

    public async Task<PagedResult<AdminPropertyItemDto>> GetPropertiesAsync(
        PropertyStatus? status,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Properties.GetAdminPagedPropertiesAsync(
            status, search, page, pageSize, cancellationToken);
    }

    public async Task<AdminPropertyItemDto> TogglePropertyVisibilityAsync(
        Guid publicId,
        CancellationToken cancellationToken = default)
    {
        var property = await _unitOfWork.Properties
            .GetByPublicIdWithImagesAndOwnerAsync(publicId, cancellationToken)
            ?? throw new NotFoundException($"Property '{publicId}' was not found.");

        property.SetVisibility(!property.IsHidden);
        _unitOfWork.Properties.Update(property);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return MapProperty(property);
    }

    public async Task<PagedResult<AdminOfferAuditItemDto>> GetOffersAsync(
        OfferStatus? status,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Offers.GetAdminPagedOffersAsync(
            status, search, page, pageSize, cancellationToken);
    }

    private static AdminUserItemDto MapUser(ApplicationUser user) => new(
        user.PublicId,
        user.FullName,
        user.Email ?? string.Empty,
        user.UserType,
        user.IsActive,
        user.CreatedAtUtc);

    private static AdminPropertyItemDto MapProperty(Property property) => new(
        property.PublicId,
        property.Title,
        property.City,
        property.ListingType,
        property.PropertyType,
        property.Status,
        property.Price,
        property.AreaSqm,
        property.Owner?.FullName ?? string.Empty,
        property.IsHidden,
        property.CreatedAt);
}
