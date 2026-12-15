using Makanak.Application.Common.Interfaces;
using Makanak.Application.Common.Models;
using Makanak.Application.DTOs.Offers;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Domain.Exceptions;

namespace Makanak.Application.Services;

/// <summary>
/// Negotiation service orchestrating offer workflows with transactional consistency.
/// DbContext leak eliminated: all operations go strictly through IUnitOfWork abstractions.
/// IDOR protection: not-party callers receive 404 (not 403).
/// </summary>
public sealed class NegotiationService : INegotiationService
{
    private readonly IUnitOfWork _unitOfWork;

    public NegotiationService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<OfferDetailsDto> CreateInitialOfferAsync(
        CreateOfferRequestDto request,
        long seekerInternalId,
        CancellationToken cancellationToken = default)
    {
        var property = await _unitOfWork.Properties.GetByPublicIdWithImagesAndOwnerAsync(request.PropertyPublicId, cancellationToken);
        if (property == null || property.IsDeleted)
        {
            throw new NotFoundException($"Property with identifier '{request.PropertyPublicId}' was not found.");
        }

        if (!property.Owner.IsActive)
        {
            throw new PropertyUnavailableException("This property is not currently available for offers.");
        }

        // Rule: Offers are only allowed on Available properties
        property.EnsureIsAvailable();

        // Rule: Initial offer must be at least 50% of the property asking price
        var minAllowedPrice = Math.Round(property.Price * 0.5m, 2);
        if (request.InitialPrice < minAllowedPrice)
        {
            throw new InvalidOfferOperationException(
                $"Initial offer price must be at least 50% of the asking price ({minAllowedPrice:N0} EGP).");
        }
        if (request.InitialPrice > property.Price)
        {
            throw new InvalidOfferOperationException(
                $"Initial offer price cannot exceed the asking price ({property.Price:N0} EGP).");
        }

        // Rule: A seeker may not offer on their own property
        if (property.OwnerId == seekerInternalId)
        {
            throw new OwnPropertyOfferException();
        }

        // Rule: Only one active (Pending/Countered) offer per seeker per property
        bool hasActiveOffer = await _unitOfWork.Offers.HasActiveOfferAsync(property.Id, seekerInternalId, cancellationToken);
        if (hasActiveOffer)
        {
            throw new DuplicateActiveOfferException();
        }

        // Rule: Maximum 5 simultaneous Pending offers awaiting owner response per seeker
        int pendingOffersCount = await _unitOfWork.Offers.CountPendingOffersBySeekerAsync(seekerInternalId, cancellationToken);
        if (pendingOffersCount >= Offer.MaxPendingOffersPerSeeker)
        {
            throw new PendingOfferLimitExceededException(Offer.MaxPendingOffersPerSeeker);
        }

        var offer = Offer.Create(property.Id, seekerInternalId, request.InitialPrice);

        // The history row needs the database-generated offer Id, so save twice,
        // inside one transaction: an offer is never persisted without its history.
        await _unitOfWork.ExecuteTransactionAsync(async () =>
        {
            await _unitOfWork.Offers.AddAsync(offer, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            // Record submission in immutable negotiation audit trail
            _unitOfWork.NegotiationHistories.Add(NegotiationHistory.Record(
                offer.Id,
                seekerInternalId,
                NegotiationActionType.Submitted,
                offer.InitialPrice,
                offer.RoundNumber,
                offer.CreatedAt));

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }, cancellationToken);

        // Reload with details for full response
        var createdOffer = await _unitOfWork.Offers.GetByPublicIdWithDetailsAsync(offer.PublicId, cancellationToken);
        return await MapToOfferDetailsDtoAsync(createdOffer!, seekerInternalId, cancellationToken);
    }

    public async Task<OfferDetailsDto> CounterOfferAsync(
        Guid offerPublicId,
        CounterOfferRequestDto request,
        long actorInternalId,
        CancellationToken cancellationToken = default)
    {
        var offer = await _unitOfWork.Offers.GetByPublicIdWithDetailsAsync(offerPublicId, cancellationToken);
        if (offer == null || offer.Property.IsDeleted)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        // IDOR protection: only property owner can counter
        if (offer.Property.OwnerId != actorInternalId)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        // Check if property is sold or hidden
        if (offer.Property.Status == PropertyStatus.Sold)
        {
            throw new PropertyUnavailableException("Cannot counter an offer on a sold property.");
        }
        if (offer.Property.IsHidden)
        {
            throw new PropertyUnavailableException("Cannot counter an offer on a hidden property.");
        }

        var allowedActions = offer.GetAllowedActions(
            "Owner", offer.Property.Status, offer.Property.IsDeleted, offer.Property.IsHidden,
            offer.Property.Owner.IsActive, offer.Seeker.IsActive);
        if (!allowedActions.Contains("counter"))
        {
            throw new ForbiddenActionException("Negotiation is paused because one of the accounts is suspended.");
        }

        if (request.CounterPrice <= offer.InitialPrice)
        {
            throw new InvalidOfferOperationException(
                $"Counter offer price must be greater than the seeker's initial offer ({offer.InitialPrice:N0} EGP).");
        }
        if (request.CounterPrice > offer.Property.Price)
        {
            throw new InvalidOfferOperationException(
                $"Counter offer price cannot exceed the property asking price ({offer.Property.Price:N0} EGP).");
        }

        // Invariant: Counter enforces max rounds (<= 2)
        offer.Counter(request.CounterPrice);
        _unitOfWork.Offers.Update(offer);

        _unitOfWork.NegotiationHistories.Add(NegotiationHistory.Record(
            offer.Id,
            actorInternalId,
            NegotiationActionType.Countered,
            request.CounterPrice,
            offer.RoundNumber,
            offer.UpdatedAt));

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await MapToOfferDetailsDtoAsync(offer, actorInternalId, cancellationToken);
    }

    public async Task<OfferDetailsDto> AcceptOfferAsync(
        Guid offerPublicId,
        long actorInternalId,
        OfferHandoffRequestDto? handoff = null,
        CancellationToken cancellationToken = default)
    {
        var offer = await _unitOfWork.Offers.GetByPublicIdWithDetailsAsync(offerPublicId, cancellationToken);
        if (offer == null || offer.Property.IsDeleted)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        bool isOwner = offer.Property.OwnerId == actorInternalId;
        bool isSeeker = offer.SeekerId == actorInternalId;

        if (!isOwner && !isSeeker)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        string role = isOwner ? "Owner" : "Seeker";
        var allowedActions = offer.GetAllowedActions(role, offer.Property.Status, offer.Property.IsDeleted, offer.Property.IsHidden,
            offer.Property.Owner.IsActive, offer.Seeker.IsActive);
        if (!allowedActions.Contains("accept"))
        {
            throw new ForbiddenActionException($"You are not permitted to accept this offer in its current state ('{offer.Status}').");
        }

        var property = offer.Property;
        decimal finalPrice = offer.CounterPrice ?? offer.InitialPrice;

        // Atomic Unit of Work isolated transaction
        await _unitOfWork.ExecuteTransactionAsync(async () =>
        {
            // 1. Mark target offer as Accepted and set handoff details
            offer.Accept();

            var resolvedContact = isOwner && !string.IsNullOrWhiteSpace(handoff?.ContactInfo)
                ? handoff.ContactInfo
                : property.Owner.PhoneNumber;

            if (isOwner)
            {
                offer.SetHandoffDetails(
                    handoff?.ViewingSchedule,
                    handoff?.HasFlexibleSchedule ?? false,
                    resolvedContact,
                    handoff?.HandoffNote);
            }
            else if (!string.IsNullOrWhiteSpace(resolvedContact))
            {
                offer.SetHandoffDetails(
                    offer.OwnerViewingSchedule,
                    offer.HasFlexibleSchedule,
                    resolvedContact,
                    offer.OwnerHandoffNote);
            }

            _unitOfWork.Offers.Update(offer);

            // 2. Mark property as Sold atomically
            property.MarkAsSold();
            _unitOfWork.Properties.Update(property);

            // 3. Reject competing pending/countered offers using internal clustered key joins
            var competingOffers = await _unitOfWork.Offers.GetPendingOffersByPropertyIdAsync(
                property.Id, offer.Id, cancellationToken);

            foreach (var competing in competingOffers)
            {
                competing.Reject();
                _unitOfWork.Offers.Update(competing);

                _unitOfWork.NegotiationHistories.Add(NegotiationHistory.Record(
                    competing.Id,
                    // Attributed to the owner: the accepter may be another seeker,
                    // whose name must not appear in a competitor's history.
                    property.OwnerId,
                    NegotiationActionType.Rejected,
                    competing.CounterPrice ?? competing.InitialPrice,
                    competing.RoundNumber,
                    DateTime.UtcNow));
            }

            // 4. Audit record for the accepted offer
            _unitOfWork.NegotiationHistories.Add(NegotiationHistory.Record(
                offer.Id,
                actorInternalId,
                NegotiationActionType.Accepted,
                finalPrice,
                offer.RoundNumber,
                offer.UpdatedAt));

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }, cancellationToken);

        return await MapToOfferDetailsDtoAsync(offer, actorInternalId, cancellationToken);
    }

    public async Task<OfferDetailsDto> UpdateOfferHandoffAsync(
        Guid offerPublicId,
        OfferHandoffRequestDto request,
        long ownerInternalId,
        CancellationToken cancellationToken = default)
    {
        var offer = await _unitOfWork.Offers.GetByPublicIdWithDetailsAsync(offerPublicId, cancellationToken);
        if (offer == null || offer.Property.IsDeleted)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        // IDOR protection: only the property's owner can set/update handoff details
        if (offer.Property.OwnerId != ownerInternalId)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        var contactInfo = string.IsNullOrWhiteSpace(request.ContactInfo)
            ? offer.Property.Owner.PhoneNumber
            : request.ContactInfo;

        offer.SetHandoffDetails(
            request.ViewingSchedule,
            request.HasFlexibleSchedule,
            contactInfo,
            request.HandoffNote);

        _unitOfWork.Offers.Update(offer);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await MapToOfferDetailsDtoAsync(offer, ownerInternalId, cancellationToken);
    }

    public async Task<OfferDetailsDto> RejectOfferAsync(
        Guid offerPublicId,
        long actorInternalId,
        CancellationToken cancellationToken = default)
    {
        var offer = await _unitOfWork.Offers.GetByPublicIdWithDetailsAsync(offerPublicId, cancellationToken);
        if (offer == null || offer.Property.IsDeleted)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        bool isOwner = offer.Property.OwnerId == actorInternalId;
        bool isSeeker = offer.SeekerId == actorInternalId;

        if (!isOwner && !isSeeker)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        string role = isOwner ? "Owner" : "Seeker";
        var allowedActions = offer.GetAllowedActions(role, offer.Property.Status, offer.Property.IsDeleted, offer.Property.IsHidden,
            offer.Property.Owner.IsActive, offer.Seeker.IsActive);
        if (!allowedActions.Contains("reject"))
        {
            throw new ForbiddenActionException($"You are not permitted to reject this offer in its current state ('{offer.Status}').");
        }

        decimal priceAtAction = offer.CounterPrice ?? offer.InitialPrice;

        offer.Reject();
        _unitOfWork.Offers.Update(offer);

        _unitOfWork.NegotiationHistories.Add(NegotiationHistory.Record(
            offer.Id,
            actorInternalId,
            NegotiationActionType.Rejected,
            priceAtAction,
            offer.RoundNumber,
            offer.UpdatedAt));

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await MapToOfferDetailsDtoAsync(offer, actorInternalId, cancellationToken);
    }

    public async Task<OfferDetailsDto> WithdrawOfferAsync(
        Guid offerPublicId,
        long seekerInternalId,
        string? rowVersion,
        CancellationToken cancellationToken = default)
    {
        var offer = await _unitOfWork.Offers.GetByPublicIdWithDetailsAsync(offerPublicId, cancellationToken);
        if (offer == null || offer.Property.IsDeleted)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        // IDOR protection: only the owning seeker can withdraw
        if (offer.SeekerId != seekerInternalId)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        if (!string.IsNullOrWhiteSpace(rowVersion))
        {
            var currentToken = Convert.ToBase64String(offer.RowVersion);
            if (!string.Equals(currentToken, rowVersion, StringComparison.Ordinal))
            {
                throw new ConcurrencyConflictException("Concurrency conflict: the offer has been modified by another process.");
            }
        }

        var allowedActions = offer.GetAllowedActions("Seeker", offer.Property.Status, offer.Property.IsDeleted, offer.Property.IsHidden,
            offer.Property.Owner.IsActive, offer.Seeker.IsActive);
        if (!allowedActions.Contains("reject"))
        {
            throw new ForbiddenActionException($"You are not permitted to withdraw this offer in its current state ('{offer.Status}').");
        }

        decimal priceAtAction = offer.CounterPrice ?? offer.InitialPrice;
        offer.Reject();
        _unitOfWork.Offers.Update(offer);

        _unitOfWork.NegotiationHistories.Add(NegotiationHistory.Record(
            offer.Id,
            seekerInternalId,
            NegotiationActionType.Rejected,
            priceAtAction,
            offer.RoundNumber,
            offer.UpdatedAt));

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await MapToOfferDetailsDtoAsync(offer, seekerInternalId, cancellationToken);
    }

    public async Task<OfferDetailsDto> GetOfferDetailsAsync(
        Guid offerPublicId,
        long callerInternalId,
        CancellationToken cancellationToken = default)
    {
        var offer = await _unitOfWork.Offers.GetByPublicIdWithDetailsAsync(offerPublicId, cancellationToken);
        if (offer == null || offer.Property.IsDeleted)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        bool isOwner = offer.Property.OwnerId == callerInternalId;
        bool isSeeker = offer.SeekerId == callerInternalId;

        // IDOR safe: not-party gets 404
        if (!isOwner && !isSeeker)
        {
            throw new NotFoundException($"Offer '{offerPublicId}' was not found.");
        }

        return await MapToOfferDetailsDtoAsync(offer, callerInternalId, cancellationToken);
    }

    public async Task<PagedResult<OfferListItemDto>> GetSeekerOffersAsync(
        long seekerInternalId,
        OfferStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Offers.GetSeekerOffersAsync(seekerInternalId, status, page, pageSize, cancellationToken);
    }

    public async Task<PagedResult<OfferListItemDto>> GetOwnerIncomingOffersAsync(
        long ownerInternalId,
        OfferStatus? status,
        Guid? propertyPublicId,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Offers.GetOwnerIncomingOffersAsync(ownerInternalId, status, propertyPublicId, page, pageSize, cancellationToken);
    }

    private async Task<OfferDetailsDto> MapToOfferDetailsDtoAsync(
        Offer offer,
        long callerInternalId,
        CancellationToken cancellationToken)
    {
        var histories = await _unitOfWork.NegotiationHistories.GetHistoryByOfferIdAsync(offer.Id, cancellationToken);

        bool isOwner = offer.Property.OwnerId == callerInternalId;
        string callerRole = isOwner ? "Owner" : "Seeker";

        var allowedActions = offer.GetAllowedActions(callerRole, offer.Property.Status, offer.Property.IsDeleted, offer.Property.IsHidden,
            offer.Property.Owner.IsActive, offer.Seeker.IsActive);

        var counterparty = isOwner
            ? new OfferCounterpartyDto(offer.Seeker.PublicId, offer.Seeker.FullName)
            : new OfferCounterpartyDto(offer.Property.Owner.PublicId, offer.Property.Owner.FullName);

        var historyDtos = histories.Select(h => new NegotiationHistoryItemDto(
            ActorFullName: h.ActionByUser?.FullName ?? "Unknown",
            ActorRole: h.ActionByUserId == offer.Property.OwnerId ? "Owner" : "Seeker",
            ActionType: h.ActionType,
            Price: h.ProposedPrice,
            RoundNumber: h.RoundNumber,
            CreatedAt: h.Timestamp
        )).ToList();

        var primaryImage = offer.Property.Images.Where(i => i.IsPrimary).Select(i => i.ImageUrl).FirstOrDefault()
            ?? offer.Property.Images.Select(i => i.ImageUrl).FirstOrDefault();

        bool showHandoff = offer.Status == OfferStatus.Accepted;

        return new OfferDetailsDto(
            PublicId: offer.PublicId,
            Property: new OfferPropertySummaryDto(
                offer.Property.PublicId,
                offer.Property.Title,
                offer.Property.City,
                primaryImage,
                offer.Property.ListingType,
                offer.Property.Status,
                offer.Property.IsHidden,
                isOwner ? offer.Seeker.IsActive : offer.Property.Owner.IsActive
            ),
            Counterparty: counterparty,
            MyOfferPrice: offer.InitialPrice,
            LatestPrice: offer.CounterPrice ?? offer.InitialPrice,
            RoundNumber: offer.RoundNumber,
            Status: offer.Status,
            CreatedAt: offer.CreatedAt,
            UpdatedAt: offer.UpdatedAt,
            AllowedActions: allowedActions,
            History: historyDtos,
            RowVersion: Convert.ToBase64String(offer.RowVersion),
            OwnerViewingSchedule: showHandoff ? offer.OwnerViewingSchedule : null,
            HasFlexibleSchedule: showHandoff ? offer.HasFlexibleSchedule : null,
            OwnerContactInfo: showHandoff ? offer.OwnerContactInfo : null,
            OwnerHandoffNote: showHandoff ? offer.OwnerHandoffNote : null
        );
    }
}
