using Microsoft.EntityFrameworkCore;
using Makanak.Application.Common.Interfaces;
using Makanak.Application.Common.Models;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Infrastructure.Data;

namespace Makanak.Infrastructure.Repositories;

public sealed class UserRepository : IUserRepository
{
    private readonly ApplicationDbContext _context;

    public UserRepository(ApplicationDbContext context) => _context = context;

    public async Task<ApplicationUser?> GetByPublicIdAsync(Guid publicId, CancellationToken cancellationToken = default)
    {
        return await _context.Users
            .FirstOrDefaultAsync(u => u.PublicId == publicId, cancellationToken);
    }

    public async Task<ApplicationUser?> GetByIdAsync(long id, CancellationToken cancellationToken = default)
    {
        return await _context.Users
            .FirstOrDefaultAsync(u => u.Id == id, cancellationToken);
    }

    public async Task<PagedResult<ApplicationUser>> GetPagedUsersAsync(
        UserType? role,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Users.AsNoTracking().AsQueryable();

        if (role.HasValue)
            query = query.Where(u => u.UserType == role.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(u =>
                u.FullName.ToLower().Contains(term) ||
                (u.Email != null && u.Email.ToLower().Contains(term)));
        }

        query = query.OrderByDescending(u => u.CreatedAtUtc);

        var totalCount = await query.CountAsync(cancellationToken);
        page = page <= 0 ? 1 : page;
        pageSize = pageSize <= 0
            ? PagedResult<ApplicationUser>.DefaultPageSize
            : Math.Min(pageSize, PagedResult<ApplicationUser>.MaxPageSize);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<ApplicationUser>(items, totalCount, page, pageSize);
    }

    public async Task<int> CountAsync(CancellationToken cancellationToken = default)
    {
        return await _context.Users.CountAsync(cancellationToken);
    }

    public async Task<bool> ExistsByPhoneNumberAsync(
        string normalizedPhoneNumber,
        long? excludeUserId = null,
        CancellationToken cancellationToken = default)
    {
        return await _context.Users
            .AsNoTracking()
            .AnyAsync(
                u => u.PhoneNumber == normalizedPhoneNumber &&
                     (!excludeUserId.HasValue || u.Id != excludeUserId.Value),
                cancellationToken);
    }

    public void Update(ApplicationUser user) => _context.Users.Update(user);
}

