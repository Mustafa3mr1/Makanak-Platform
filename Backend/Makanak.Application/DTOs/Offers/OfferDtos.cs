using Makanak.Domain.Enums;

namespace Makanak.Application.DTOs.Offers;

public record OfferPropertySummaryDto(
    Guid PublicId,
    string Title,
    string City,
    string? PrimaryImageUrl,
    ListingType ListingType,
    PropertyStatus Status,
    bool IsHidden = false,
    bool IsCounterpartyActive = true
);

public record OfferCounterpartyDto(
    Guid PublicId,
    string FullName
);

public record NegotiationHistoryItemDto(
    string ActorFullName,
    string ActorRole,
    NegotiationActionType ActionType,
    decimal Price,
    int RoundNumber,
    DateTime CreatedAt
);

public record OfferListItemDto(
    Guid PublicId,
    OfferPropertySummaryDto Property,
    OfferCounterpartyDto Counterparty,
    decimal MyOfferPrice,
    decimal LatestPrice,
    int RoundNumber,
    OfferStatus Status,
    DateTime CreatedAt,
    DateTime? UpdatedAt
);

public record OfferDetailsDto(
    Guid PublicId,
    OfferPropertySummaryDto Property,
    OfferCounterpartyDto Counterparty,
    decimal MyOfferPrice,
    decimal LatestPrice,
    int RoundNumber,
    OfferStatus Status,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    IReadOnlyList<string> AllowedActions,
    IReadOnlyList<NegotiationHistoryItemDto> History,
    string RowVersion,
    string? OwnerViewingSchedule = null,
    bool? HasFlexibleSchedule = null,
    string? OwnerContactInfo = null,
    string? OwnerHandoffNote = null
);

public record OfferHandoffRequestDto(
    string? ViewingSchedule = null,
    bool HasFlexibleSchedule = false,
    string? ContactInfo = null,
    string? HandoffNote = null
);

public record CreateOfferRequestDto(
    Guid PropertyPublicId,
    decimal InitialPrice
);

public record CounterOfferRequestDto(
    decimal CounterPrice
);

public record WithdrawOfferRequestDto(
    string? RowVersion
);
