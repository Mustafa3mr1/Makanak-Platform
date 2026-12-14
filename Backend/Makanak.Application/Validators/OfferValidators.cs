using FluentValidation;
using Makanak.Application.DTOs.Offers;

namespace Makanak.Application.Validators;

public class CreateOfferRequestValidator : AbstractValidator<CreateOfferRequestDto>
{
    public CreateOfferRequestValidator()
    {
        RuleFor(x => x.PropertyPublicId)
            .NotEmpty().WithMessage("Property public identifier is required.");

        RuleFor(x => x.InitialPrice)
            .GreaterThan(0).WithMessage("Initial offer price must be greater than zero.")
            .LessThanOrEqualTo(1_000_000_000m).WithMessage("Offer price cannot exceed 1,000,000,000 EGP.");
    }
}

public class CounterOfferRequestValidator : AbstractValidator<CounterOfferRequestDto>
{
    public CounterOfferRequestValidator()
    {
        RuleFor(x => x.CounterPrice)
            .GreaterThan(0).WithMessage("Counter offer price must be greater than zero.")
            .LessThanOrEqualTo(1_000_000_000m).WithMessage("Offer price cannot exceed 1,000,000,000 EGP.");
    }
}

public class OfferHandoffRequestValidator : AbstractValidator<OfferHandoffRequestDto>
{
    public OfferHandoffRequestValidator()
    {
        RuleFor(x => x.ViewingSchedule)
            .MaximumLength(500).WithMessage("Viewing schedule cannot exceed 500 characters.");

        RuleFor(x => x.ContactInfo)
            .MaximumLength(200).WithMessage("Contact info cannot exceed 200 characters.")
            .Must(UpdateUserProfileValidator.IsValidEgyptianMobile)
            .WithMessage("Please enter a valid Egyptian mobile number (e.g., 01012345678 or +201012345678).")
            .When(x => !string.IsNullOrWhiteSpace(x.ContactInfo));

        RuleFor(x => x.HandoffNote)
            .MaximumLength(1000).WithMessage("Handoff note cannot exceed 1000 characters.");
    }
}
