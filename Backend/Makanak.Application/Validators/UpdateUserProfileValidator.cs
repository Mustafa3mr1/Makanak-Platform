using System.Text.RegularExpressions;
using FluentValidation;
using Makanak.Application.DTOs.Auth;

namespace Makanak.Application.Validators;

public class UpdateUserProfileValidator : AbstractValidator<UpdateUserProfileRequestDto>
{
    private static readonly Regex EgyptianMobileRegex =
        new(@"^(?:(?:\+|00)?20|0)1[0125]\d{8}$", RegexOptions.Compiled);

    public UpdateUserProfileValidator()
    {
        RuleFor(x => x.FullName)
            .NotEmpty().WithMessage("Full name is required.")
            .MinimumLength(2).WithMessage("Full name must be at least 2 characters.")
            .MaximumLength(100).WithMessage("Full name must not exceed 100 characters.");

        RuleFor(x => x.PhoneNumber)
            .NotEmpty().WithMessage("Egyptian mobile phone number is required.")
            .MaximumLength(20).WithMessage("Phone number must not exceed 20 characters.")
            .Must(IsValidEgyptianMobile)
            .WithMessage("Please enter a valid Egyptian mobile number (e.g., 01012345678 or +201012345678).");
    }

    internal static bool IsValidEgyptianMobile(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return false;
        var normalized = Regex.Replace(phone.Trim(), @"[\s-]+", "");
        return EgyptianMobileRegex.IsMatch(normalized);
    }
}
