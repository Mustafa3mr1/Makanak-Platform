using System.Globalization;
using System.Text;
using Makanak.Application.DTOs.Properties;

namespace Makanak.Application.Common;

/// <summary>
/// Canonical city names and accepted spellings shared by property forms,
/// filtering, and search. Database comparisons use the returned aliases so
/// the resulting IQueryable remains translatable by EF Core.
/// </summary>
public static class EgyptianCityCatalog
{
    private static readonly IReadOnlyList<CityDefinition> KnownCities =
    [
        City("6th-of-october", "6th of October City", "مدينة ٦ أكتوبر", "6th of October", "6 October", "6 October City", "6th October", "6 of October", "6 اكتوبر", "٦ اكتوبر", "٦ أكتوبر", "6th of October City"),
        City("alexandria", "Alexandria", "الإسكندرية", "Alex", "الاسكندرية"),
        City("cairo", "Cairo", "القاهرة"),
        City("downtown-cairo", "Downtown Cairo", "وسط البلد", "Downtown", "Downtown Cairo", "وسط القاهرة", "وسط البلد بالقاهرة"),
        City("el-gouna", "El Gouna", "الجونة", "Gouna", "الغردقة - الجونة"),
        City("giza", "Giza", "الجيزة"),
        City("heliopolis", "Heliopolis", "مصر الجديدة", "Misr El Gedida", "Masr El Gedida"),
        City("maadi", "Maadi", "المعادي", "El Maadi", "Degla Maadi", "Maadi, Cairo"),
        City("nasr-city", "Nasr City", "مدينة نصر", "Madinet Nasr", "Madinat Nasr"),
        City("new-cairo", "New Cairo", "القاهرة الجديدة", "التجمع الخامس", "Fifth Settlement", "El Tagamoa", "Tagamoa"),
        City("north-coast", "North Coast", "الساحل الشمالي", "Sahel", "الساحل"),
        City("sheikh-zayed", "Sheikh Zayed", "الشيخ زايد", "Sheikh Zayed City", "El Sheikh Zayed", "El-Sheikh Zayed", "مدينة الشيخ زايد"),
        City("smart-village", "Smart Village", "القرية الذكية", "Smart Village, Giza"),
        City("zamalek", "Zamalek", "الزمالك", "El Zamalek"),
    ];

    public static IReadOnlyList<CityOptionDto> KnownOptions => KnownCities
        .Select(city => new CityOptionDto(
            city.EnglishName,
            city.Key,
            city.EnglishName,
            city.ArabicName,
            city.Aliases,
            true))
        .ToArray();

    public static string Normalize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return string.Empty;

        var decomposed = value.Normalize(NormalizationForm.FormD);
        var normalized = new StringBuilder(decomposed.Length);
        var previousWasSeparator = true;

        foreach (var original in decomposed)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(original);
            if (category is UnicodeCategory.NonSpacingMark or UnicodeCategory.SpacingCombiningMark or UnicodeCategory.EnclosingMark || original == '\u0640')
                continue;

            var character = original switch
            {
                '\u0622' or '\u0623' or '\u0625' => '\u0627', // أ إ آ -> ا
                '\u0649' => '\u064a', // ى -> ي
                '\u0629' => '\u0647', // ة -> ه
                >= '\u0660' and <= '\u0669' => (char)('0' + original - '\u0660'),
                >= '\u06f0' and <= '\u06f9' => (char)('0' + original - '\u06f0'),
                _ => char.ToLowerInvariant(original)
            };

            if (char.IsLetterOrDigit(character))
            {
                normalized.Append(character);
                previousWasSeparator = false;
            }
            else if (!previousWasSeparator)
            {
                normalized.Append(' ');
                previousWasSeparator = true;
            }
        }

        return normalized.ToString().Trim();
    }

    public static CityDefinition? Resolve(string? value)
    {
        var normalized = Normalize(value);
        if (normalized.Length == 0) return null;

        return KnownCities.FirstOrDefault(city =>
            Normalize(city.Key) == normalized ||
            city.AllNames.Any(name => Normalize(name) == normalized));
    }

    /// <summary>
    /// Returns known equivalent spellings for SQL equality/contains filters.
    /// Unknown input remains a single trimmed search term.
    /// </summary>
    public static IReadOnlyList<string> GetSearchTerms(string? value)
    {
        var city = Resolve(value);
        return city is null
            ? string.IsNullOrWhiteSpace(value) ? Array.Empty<string>() : [value.Trim()]
            : city.AllNames.Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
    }

    /// <summary>
    /// Resolves unknown input to matching stored city spellings by normalized
    /// equality. Only distinct city strings are inspected; property rows stay
    /// in the database query.
    /// </summary>
    public static IReadOnlyList<string> ResolveStoredCityVariants(string? value, IEnumerable<string> storedCities)
    {
        var knownCity = Resolve(value);
        if (knownCity is not null) return knownCity.AllNames;
        if (string.IsNullOrWhiteSpace(value)) return Array.Empty<string>();

        var normalized = Normalize(value);
        if (normalized.Length == 0) return [value.Trim()];

        var matches = storedCities
            .Where(city => Normalize(city) == normalized)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
        return matches.Length > 0 ? matches : [value.Trim()];
    }

    public static IReadOnlyList<CityOptionDto> MergeWithDatabaseCities(IEnumerable<string> databaseCities)
    {
        var options = KnownOptions.ToList();
        var unknownCities = databaseCities
            .Where(city => !string.IsNullOrWhiteSpace(city) && Resolve(city) is null)
            .GroupBy(Normalize, StringComparer.Ordinal)
            .Select(group => group.First().Trim())
            .OrderBy(city => city, StringComparer.OrdinalIgnoreCase);

        options.AddRange(unknownCities.Select(city => new CityOptionDto(
            city,
            Normalize(city),
            city,
            city,
            [city],
            false)));

        return options;
    }

    private static CityDefinition City(string key, string english, string arabic, params string[] aliases) =>
        new(key, english, arabic, aliases);
}

public sealed record CityDefinition(
    string Key,
    string EnglishName,
    string ArabicName,
    IReadOnlyList<string> Aliases)
{
    public IReadOnlyList<string> AllNames => [Key, EnglishName, ArabicName, .. Aliases];
}
