using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Makanak.Application.Common.Interfaces;
using Makanak.Application.Common.Models;
using Makanak.Application.DTOs.Admin;
using Makanak.Domain.Enums;

namespace Makanak.Api.Controllers;

/// <summary>
/// Administrative API: platform metrics, user suspension, property moderation,
/// and offers overview. Every endpoint requires the Admin role.
/// </summary>
[Authorize(Roles = "Admin")]
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public class AdminController : ControllerBase
{
    private readonly IAdminService _adminService;
    private readonly ICurrentUserService _currentUserService;

    public AdminController(IAdminService adminService, ICurrentUserService currentUserService)
    {
        _adminService = adminService;
        _currentUserService = currentUserService;
    }

    /// <summary>
    /// Platform-wide KPI snapshot for the Admin dashboard.
    /// </summary>
    [HttpGet("dashboard")]
    [ProducesResponseType(typeof(AdminDashboardStatsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetDashboard(CancellationToken cancellationToken)
    {
        var result = await _adminService.GetDashboardStatsAsync(cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Paged user directory with optional role and search filters.
    /// </summary>
    [HttpGet("users")]
    [ProducesResponseType(typeof(PagedResult<AdminUserItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetUsers(
        [FromQuery] UserType? role,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        var result = await _adminService.GetUsersAsync(role, search, page, pageSize, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Suspends or reactivates a user account. Administrators cannot deactivate themselves.
    /// </summary>
    [HttpPut("users/{publicId:guid}/toggle-status")]
    [ProducesResponseType(typeof(AdminUserItemDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ToggleUserStatus(
        [FromRoute] Guid publicId,
        CancellationToken cancellationToken)
    {
        var currentAdminId = _currentUserService.GetCurrentUserId();
        var result = await _adminService.ToggleUserStatusAsync(publicId, currentAdminId, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Paged property moderation list with optional status and search filters.
    /// </summary>
    [HttpGet("properties")]
    [ProducesResponseType(typeof(PagedResult<AdminPropertyItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetProperties(
        [FromQuery] PropertyStatus? status,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        var result = await _adminService.GetPropertiesAsync(status, search, page, pageSize, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Hides or re-approves a property listing without deleting it.
    /// </summary>
    [HttpPut("properties/{publicId:guid}/toggle-visibility")]
    [ProducesResponseType(typeof(AdminPropertyItemDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> TogglePropertyVisibility(
        [FromRoute] Guid publicId,
        CancellationToken cancellationToken)
    {
        var result = await _adminService.TogglePropertyVisibilityAsync(publicId, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Paged offers overview / audit trail with optional status and search filters.
    /// </summary>
    [HttpGet("offers")]
    [ProducesResponseType(typeof(PagedResult<AdminOfferAuditItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetOffers(
        [FromQuery] OfferStatus? status,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        var result = await _adminService.GetOffersAsync(status, search, page, pageSize, cancellationToken);
        return Ok(result);
    }
}
