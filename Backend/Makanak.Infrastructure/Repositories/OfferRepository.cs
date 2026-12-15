using Microsoft.EntityFrameworkCore;
using Makanak.Application.Common.Interfaces;
using Makanak.Application.Common.Models;
using Makanak.Application.DTOs.Admin;
using Makanak.Application.DTOs.Offers;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Infrastructure.Data;

namespace Makanak.Infrastructure.Repositories;

public sealed class OfferRepository : IOfferRepository
{
    private readonly ApplicationDbContext _context;

    public OfferRepository(ApplicationDbContext context) => _context = context;

    public async Task<Offer?> GetByPublicIdAsync(Guid publicId, CancellationToken cancellationToken = default)
    {
        return await _context.Offers
            .FirstOrDefaultAsync(o => o.PublicId == publicId, cancellationToken);
    }

    public async Task<Offer?> GetByPublicIdWithDetailsAsync(Guid publicId, CancellationToken cancellationToken = default)
    {
        return await _context.Offers
            .IgnoreQueryFilters()
            .Include(o => o.Property)
                .ThenInclude(p => p.Images)
            .Include(o => o.Property)
                .ThenInclude(p => p.Owner)
            .Include(o => o.Seeker)
            .FirstOrDefaultAsync(o => o.PublicId == publicId, cancellationToken);
    }

    public async Task<bool> HasActiveOfferAsync(long propertyId, long seekerId, CancellationToken cancellationToken = default)
    {
        return await _context.Offers
            .AnyAsync(o => o.PropertyId == propertyId &&
                           o.SeekerId == seekerId &&
                           (o.Status == OfferStatus.Pending || o.Status == OfferStatus.Countered),
                      cancellationToken);
    }

    public async Task<int> CountPendingOffersBySeekerAsync(long seekerId, CancellationToken cancellationToken = default)
    {
        return await _context.Offers
            .AsNoTracking()
            .CountAsync(o => o.SeekerId == seekerId &&
                             o.Status == OfferStatus.Pending &&
                             !o.Property.IsDeleted,
                        cancellationToken);
    }

    public async Task<IReadOnlyList<Offer>> GetPendingOffersByPropertyIdAsync(
        long propertyId,
        long excludeOfferId,
        CancellationToken cancellationToken = default)
    {
        return await _context.Offers
            .Where(o => o.PropertyId == propertyId &&
                        o.Id != excludeOfferId &&
                        (o.Status == OfferStatus.Pending || o.Status == OfferStatus.Countered))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Offer>> GetAcceptedOffersByPropertyIdAsync(
        long propertyId,
        CancellationToken cancellationToken = default)
    {
        return await _context.Offers
            .Where(o => o.PropertyId == propertyId && o.Status == OfferStatus.Accepted)
            .ToListAsync(cancellationToken);
    }

    public async Task<PagedResult<OfferListItemDto>> GetSeekerOffersAsync(
        long seekerId,
        OfferStatus? statusFilter,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Offers
            .AsNoTracking()
            .Where(o => o.SeekerId == seekerId && !o.Property.IsDeleted);

        if (statusFilter.HasValue)
        {
            query = query.Where(o => o.Status == statusFilter.Value);
        }

        query = query.OrderByDescending(o => o.CreatedAt);

        var totalCount = await query.CountAsync(cancellationToken);
        page = page <= 0 ? 1 : page;
        pageSize = pageSize <= 0 ? PagedResult<OfferListItemDto>.DefaultPageSize : Math.Min(pageSize, PagedResult<OfferListItemDto>.MaxPageSize);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new OfferListItemDto(
                o.PublicId,
                new OfferPropertySummaryDto(
                    o.Property.PublicId,
                    o.Property.Title,
                    o.Property.City,
                    o.Property.Images.Where(i => i.IsPrimary).Select(i => i.ImageUrl).FirstOrDefault()
                        ?? o.Property.Images.Select(i => i.ImageUrl).FirstOrDefault(),
                    o.Property.ListingType,
                    o.Property.Status,
                    o.Property.IsHidden,
                    o.Property.Owner.IsActive
                ),
                new OfferCounterpartyDto(
                    o.Property.Owner.PublicId,
                    o.Property.Owner.FullName
                ),
                o.InitialPrice,
                o.CounterPrice ?? o.InitialPrice,
                o.RoundNumber,
                o.Status,
                o.CreatedAt,
                o.UpdatedAt
            ))
            .ToListAsync(cancellationToken);

        return new PagedResult<OfferListItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<PagedResult<OfferListItemDto>> GetOwnerIncomingOffersAsync(
        long ownerId,
        OfferStatus? statusFilter,
        Guid? propertyPublicId,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Offers
            .AsNoTracking()
            .Where(o => o.Property.OwnerId == ownerId);

        if (statusFilter.HasValue)
        {
            query = query.Where(o => o.Status == statusFilter.Value);
        }

        if (propertyPublicId.HasValue)
        {
            query = query.Where(o => o.Property.PublicId == propertyPublicId.Value);
        }

        query = query.OrderByDescending(o => o.CreatedAt);

        var totalCount = await query.CountAsync(cancellationToken);
        page = page <= 0 ? 1 : page;
        pageSize = pageSize <= 0 ? PagedResult<OfferListItemDto>.DefaultPageSize : Math.Min(pageSize, PagedResult<OfferListItemDto>.MaxPageSize);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new OfferListItemDto(
                o.PublicId,
                new OfferPropertySummaryDto(
                    o.Property.PublicId,
                    o.Property.Title,
                    o.Property.City,
                    o.Property.Images.Where(i => i.IsPrimary).Select(i => i.ImageUrl).FirstOrDefault()
                        ?? o.Property.Images.Select(i => i.ImageUrl).FirstOrDefault(),
                    o.Property.ListingType,
                    o.Property.Status,
                    o.Property.IsHidden,
                    o.Seeker.IsActive
                ),
                new OfferCounterpartyDto(
                    o.Seeker.PublicId,
                    o.Seeker.FullName
                ),
                o.InitialPrice,
                o.CounterPrice ?? o.InitialPrice,
                o.RoundNumber,
                o.Status,
                o.CreatedAt,
                o.UpdatedAt
            ))
            .ToListAsync(cancellationToken);

        return new PagedResult<OfferListItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<(int PendingOffers, int TotalOffers, int AcceptedDeals, int RejectedOffers)> GetOwnerOfferCountsAsync(long ownerId, CancellationToken cancellationToken = default)
    {
        var query = _context.Offers.AsNoTracking().Where(o => o.Property.OwnerId == ownerId && !o.Property.IsDeleted);
        var counts = await query
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int pending = counts.FirstOrDefault(x => x.Status == OfferStatus.Pending)?.Count ?? 0;
        int countered = counts.FirstOrDefault(x => x.Status == OfferStatus.Countered)?.Count ?? 0;
        int accepted = counts.FirstOrDefault(x => x.Status == OfferStatus.Accepted)?.Count ?? 0;
        int rejected = counts.FirstOrDefault(x => x.Status == OfferStatus.Rejected)?.Count ?? 0;

        return (pending, pending + countered + accepted + rejected, accepted, rejected);
    }

    public async Task<Makanak.Application.DTOs.Dashboard.SeekerDashboardDto> GetSeekerDashboardCountsAsync(long seekerId, CancellationToken cancellationToken = default)
    {
        var counts = await _context.Offers.AsNoTracking()
            .Where(o => o.SeekerId == seekerId && !o.Property.IsDeleted)
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int pending = counts.FirstOrDefault(x => x.Status == OfferStatus.Pending)?.Count ?? 0;
        int countered = counts.FirstOrDefault(x => x.Status == OfferStatus.Countered)?.Count ?? 0;
        int accepted = counts.FirstOrDefault(x => x.Status == OfferStatus.Accepted)?.Count ?? 0;
        int rejected = counts.FirstOrDefault(x => x.Status == OfferStatus.Rejected)?.Count ?? 0;
        int total = pending + countered + accepted + rejected;

        return new Makanak.Application.DTOs.Dashboard.SeekerDashboardDto(
            TotalOffers: total,
            Pending: pending,
            Countered: countered,
            Accepted: accepted,
            Rejected: rejected
        );
    }

    public async Task<PagedResult<AdminOfferAuditItemDto>> GetAdminPagedOffersAsync(
        OfferStatus? status,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Offers
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(o => o.Property)
            .Include(o => o.Seeker)
            .AsQueryable();

        if (status.HasValue)
            query = query.Where(o => o.Status == status.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(o =>
                o.Property.Title.ToLower().Contains(term) ||
                o.Seeker.FullName.ToLower().Contains(term));
        }

        query = query.OrderByDescending(o => o.CreatedAt);

        var totalCount = await query.CountAsync(cancellationToken);
        page = page <= 0 ? 1 : page;
        pageSize = pageSize <= 0
            ? PagedResult<AdminOfferAuditItemDto>.DefaultPageSize
            : Math.Min(pageSize, PagedResult<AdminOfferAuditItemDto>.MaxPageSize);

        var offers = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var offerIds = offers.Select(o => o.Id).ToList();
        var histories = offerIds.Count == 0
            ? new List<NegotiationHistory>()
            : await _context.NegotiationHistories
                .AsNoTracking()
                .Include(h => h.ActionByUser)
                .Where(h => offerIds.Contains(h.OfferId))
                .OrderByDescending(h => h.Timestamp)
                .ToListAsync(cancellationToken);

        var latestByOffer = histories
            .GroupBy(h => h.OfferId)
            .ToDictionary(g => g.Key, g => g.First());

        var items = offers.Select(o =>
        {
            latestByOffer.TryGetValue(o.Id, out var latest);
            var action = latest?.ActionType.ToString() ?? NegotiationActionType.Submitted.ToString();

            return new AdminOfferAuditItemDto(
                o.PublicId,
                action,
                latest?.ActionByUser?.FullName ?? o.Seeker.FullName,
                latest?.ActionByUser?.UserType ?? UserType.Seeker,
                o.Property.Title,
                latest?.ProposedPrice ?? o.CounterPrice ?? o.InitialPrice,
                o.Status,
                latest?.Timestamp ?? o.CreatedAt);
        }).ToList();

        return new PagedResult<AdminOfferAuditItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<(int TotalOffers, int CompletedDeals)> GetAdminOfferCountsAsync(
        CancellationToken cancellationToken = default)
    {
        var total = await _context.Offers.AsNoTracking().CountAsync(cancellationToken);
        var completed = await _context.Offers.AsNoTracking()
            .CountAsync(o => o.Status == OfferStatus.Accepted, cancellationToken);
        return (total, completed);
    }

    public async Task AddAsync(Offer offer, CancellationToken cancellationToken = default)
    {
        await _context.Offers.AddAsync(offer, cancellationToken);
    }

    public void Update(Offer offer)
    {
        _context.Offers.Update(offer);
    }
}
