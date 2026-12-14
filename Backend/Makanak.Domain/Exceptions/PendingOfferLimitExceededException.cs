namespace Makanak.Domain.Exceptions;

public class PendingOfferLimitExceededException : DomainException
{
    public PendingOfferLimitExceededException(int maxPendingOffers)
        : base(
            $"You have reached the maximum limit of {maxPendingOffers} pending offers awaiting owner response. Wait for a response or withdraw a pending offer to submit a new one.",
            "pending_offer_limit_exceeded") { }
}
