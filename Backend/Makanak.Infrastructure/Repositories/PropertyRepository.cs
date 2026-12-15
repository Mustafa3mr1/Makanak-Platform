using Microsoft.EntityFrameworkCore;
using Makanak.Application.Common.Interfaces;
using Makanak.Application.Common.Models;
using Makanak.Application.Common;
using System.Linq.Expressions;
using Makanak.Application.DTOs.Admin;
using Makanak.Application.DTOs.Properties;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Infrastructure.Data;

namespace Makanak.Infrastructure.Repositories;

public sealed class PropertyRepository : IPropertyRepository
{
    private readonly ApplicationDbContext _context;

    public PropertyRepository(ApplicationDbContext context) => _context = context;

    public async Task<Property?> GetByPublicIdAsync(Guid publicId, CancellationToken cancellationToken = default)
    {
        return await _context.Properties
            .FirstOrDefaultAsync(p => p.PublicId == publicId, cancellationToken);
    }

    public async Task<Property?> GetByPublicIdWithImagesAsync(Guid publicId, CancellationToken cancellationToken = default)
    {
        return await _context.Properties
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.PublicId == publicId, cancellationToken);
    }

    public async Task<Property?> GetByPublicIdWithImagesAndOwnerAsync(Guid publicId, CancellationToken cancellationToken = default)
    {
        return await _context.Properties
            .Include(p => p.Images)
            .Include(p => p.Owner)
            .FirstOrDefaultAsync(p => p.PublicId == publicId, cancellationToken);
    }

    public async Task<PagedResult<PropertyListItemDto>> GetPagedListAsync(
        PropertyFilterQueryDto filter,
        CancellationToken cancellationToken = default)
    {
        // Public listings: Available and visible only (soft-delete handled by query filter)
        var query = _context.Properties
            .AsNoTracking()
            .Where(p => p.Status == PropertyStatus.Available && !p.IsHidden && p.Owner.IsActive);

        if (!string.IsNullOrWhiteSpace(filter.Q))
        {
            query = ApplyTextSearch(query, filter.Q, includeOwnerName: false);
        }

        if (!string.IsNullOrWhiteSpace(filter.City))
        {
            var knownCity = EgyptianCityCatalog.Resolve(filter.City);
            if (knownCity is not null)
            {
                var cityAliases = knownCity.AllNames
                    .Select(name => name.Trim().ToLowerInvariant())
                    .Distinct()
                    .ToArray();
                query = query.Where(p => cityAliases.Contains(p.City.Trim().ToLower()));
            }
            else
            {
                var city = filter.City.Trim().ToLowerInvariant();
                query = query.Where(p => p.City.Trim().ToLower() == city);
            }
        }

        if (filter.PropertyType != null && filter.PropertyType.Count > 0)
        {
            query = query.Where(p => filter.PropertyType.Contains(p.PropertyType));
        }

        if (filter.ListingType.HasValue)
        {
            query = query.Where(p => p.ListingType == filter.ListingType.Value);
        }

        if (filter.MinPrice.HasValue)
        {
            query = query.Where(p => p.Price >= filter.MinPrice.Value);
        }

        if (filter.MaxPrice.HasValue)
        {
            query = query.Where(p => p.Price <= filter.MaxPrice.Value);
        }

        // Sorting
        query = (filter.Sort?.ToLower()) switch
        {
            "priceasc" => query.OrderBy(p => p.Price).ThenByDescending(p => p.CreatedAt),
            "pricedesc" => query.OrderByDescending(p => p.Price).ThenByDescending(p => p.CreatedAt),
            _ => query.OrderByDescending(p => p.CreatedAt)
        };

        var totalCount = await query.CountAsync(cancellationToken);
        var page = filter.Page <= 0 ? 1 : filter.Page;
        var pageSize = filter.PageSize <= 0 ? PagedResult<PropertyListItemDto>.DefaultPageSize : Math.Min(filter.PageSize, PagedResult<PropertyListItemDto>.MaxPageSize);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new PropertyListItemDto(
                p.PublicId,
                p.Title,
                p.Price,
                p.ListingType,
                p.PropertyType,
                p.Status,
                p.City,
                p.Bedrooms,
                p.Bathrooms,
                p.AreaSqm,
                p.Images.Where(i => i.IsPrimary).Select(i => i.ImageUrl).FirstOrDefault()
                    ?? p.Images.Select(i => i.ImageUrl).FirstOrDefault(),
                p.CreatedAt,
                p.Latitude,
                p.Longitude,
                false
            ))
            .ToListAsync(cancellationToken);

        return new PagedResult<PropertyListItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<IReadOnlyList<string>> GetDistinctCitiesAsync(CancellationToken cancellationToken = default)
    {
        return await _context.Properties
            .AsNoTracking()
            .Select(property => property.City)
            .Distinct()
            .OrderBy(city => city)
            .ToListAsync(cancellationToken);
    }

    public async Task<PagedResult<PropertyListItemDto>> GetOwnerPropertiesAsync(
        long ownerId,
        PropertyStatus? statusFilter,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Properties
            .AsNoTracking()
            .Where(p => p.OwnerId == ownerId);

        if (statusFilter.HasValue)
        {
            query = query.Where(p => p.Status == statusFilter.Value);
        }

        query = query.OrderByDescending(p => p.CreatedAt);

        var totalCount = await query.CountAsync(cancellationToken);
        page = page <= 0 ? 1 : page;
        pageSize = pageSize <= 0 ? PagedResult<PropertyListItemDto>.DefaultPageSize : Math.Min(pageSize, PagedResult<PropertyListItemDto>.MaxPageSize);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new PropertyListItemDto(
                p.PublicId,
                p.Title,
                p.Price,
                p.ListingType,
                p.PropertyType,
                p.Status,
                p.City,
                p.Bedrooms,
                p.Bathrooms,
                p.AreaSqm,
                p.Images.Where(i => i.IsPrimary).Select(i => i.ImageUrl).FirstOrDefault()
                    ?? p.Images.Select(i => i.ImageUrl).FirstOrDefault(),
                p.CreatedAt,
                p.Latitude,
                p.Longitude,
                p.IsHidden
            ))
            .ToListAsync(cancellationToken);

        return new PagedResult<PropertyListItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<(int TotalProperties, int AvailableProperties)> GetOwnerPropertyCountsAsync(long ownerId, CancellationToken cancellationToken = default)
    {
        var query = _context.Properties.AsNoTracking().Where(p => p.OwnerId == ownerId);
        var total = await query.CountAsync(cancellationToken);
        var available = await query.Where(p => p.Status == PropertyStatus.Available).CountAsync(cancellationToken);
        return (total, available);
    }

    public async Task<(int SoldProperties, int RentedProperties)> GetOwnerSoldPropertyCountsAsync(long ownerId, CancellationToken cancellationToken = default)
    {
        var sold = await _context.Properties.AsNoTracking()
            .Where(p => p.OwnerId == ownerId && p.Status == PropertyStatus.Sold)
            .GroupBy(p => p.ListingType)
            .Select(g => new { ListingType = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int soldCount = sold.FirstOrDefault(x => x.ListingType == ListingType.Sale)?.Count ?? 0;
        int rentedCount = sold.FirstOrDefault(x => x.ListingType == ListingType.Rent)?.Count ?? 0;
        return (soldCount, rentedCount);
    }

    public async Task<PagedResult<AdminPropertyItemDto>> GetAdminPagedPropertiesAsync(
        PropertyStatus? status,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Properties
            .AsNoTracking()
            .Include(p => p.Owner)
            .AsQueryable();

        if (status.HasValue)
            query = query.Where(p => p.Status == status.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = ApplyTextSearch(query, search, includeOwnerName: true);
        }

        query = query.OrderByDescending(p => p.CreatedAt);

        var totalCount = await query.CountAsync(cancellationToken);
        page = page <= 0 ? 1 : page;
        pageSize = pageSize <= 0
            ? PagedResult<AdminPropertyItemDto>.DefaultPageSize
            : Math.Min(pageSize, PagedResult<AdminPropertyItemDto>.MaxPageSize);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new AdminPropertyItemDto(
                p.PublicId,
                p.Title,
                p.City,
                p.ListingType,
                p.PropertyType,
                p.Status,
                p.Price,
                p.AreaSqm,
                p.Owner.FullName,
                p.IsHidden,
                p.CreatedAt))
            .ToListAsync(cancellationToken);

        return new PagedResult<AdminPropertyItemDto>(items, totalCount, page, pageSize);
    }

    private static IQueryable<Property> ApplyTextSearch(
        IQueryable<Property> query,
        string search,
        bool includeOwnerName)
    {
        var terms = EgyptianCityCatalog.GetSearchTerms(search)
            .Select(term => term.Trim().ToLowerInvariant())
            .Where(term => term.Length > 0)
            .Distinct(StringComparer.Ordinal)
            .ToArray();
        if (terms.Length == 0) return query;

        var property = Expression.Parameter(typeof(Property), "property");
        var fields = new List<Expression>
        {
            Expression.Property(property, nameof(Property.Title)),
            Expression.Property(property, nameof(Property.Description)),
            Expression.Property(property, nameof(Property.City)),
            Expression.Property(property, nameof(Property.Address))
        };
        if (includeOwnerName)
        {
            var owner = Expression.Property(property, nameof(Property.Owner));
            fields.Add(Expression.Property(owner, nameof(ApplicationUser.FullName)));
        }

        Expression? predicate = null;
        var toLower = typeof(string).GetMethod(nameof(string.ToLower), Type.EmptyTypes)!;
        var contains = typeof(string).GetMethod(nameof(string.Contains), [typeof(string)])!;

        foreach (var field in fields)
        foreach (var term in terms)
        {
            var loweredField = Expression.Call(field, toLower);
            var containsTerm = Expression.Call(loweredField, contains, Expression.Constant(term));
            predicate = predicate is null ? containsTerm : Expression.OrElse(predicate, containsTerm);
        }

        return query.Where(Expression.Lambda<Func<Property, bool>>(predicate!, property));
    }

    public async Task<int> CountActiveListingsAsync(CancellationToken cancellationToken = default)
    {
        return await _context.Properties
            .AsNoTracking()
            .CountAsync(p => p.Status == PropertyStatus.Available && !p.IsHidden, cancellationToken);
    }

    public async Task AddAsync(Property property, CancellationToken cancellationToken = default)
    {
        await _context.Properties.AddAsync(property, cancellationToken);
    }

    public void Update(Property property)
    {
        _context.Properties.Update(property);
    }
}

