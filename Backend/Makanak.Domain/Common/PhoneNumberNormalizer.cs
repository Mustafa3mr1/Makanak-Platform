using System.Text.RegularExpressions;

namespace Makanak.Domain.Common;

/// <summary>
/// Normalizes Egyptian mobile numbers into canonical E.164 format (+201XXXXXXXXX)
/// so equivalent representations (010..., 2010..., 002010..., +2010...) map to one unique value.
/// </summary>
public static partial class PhoneNumberNormalizer
{
    [GeneratedRegex(@"[\s\-()]+")]
    private static partial Regex WhitespaceOrSeparatorsRegex();

    [GeneratedRegex(@"^(?:\+20|0020|20|0)(1[0125]\d{8})$")]
    private static partial Regex EgyptianMobileRegex();

    public static string? NormalizeEgyptianPhone(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return null;

        var compact = WhitespaceOrSeparatorsRegex().Replace(raw.Trim(), string.Empty);
        var match = EgyptianMobileRegex().Match(compact);

        return match.Success
            ? $"+20{match.Groups[1].Value}"
            : raw.Trim();
    }
}
