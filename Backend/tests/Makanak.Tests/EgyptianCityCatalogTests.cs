using Makanak.Application.Common;

namespace Makanak.Tests;

public class EgyptianCityCatalogTests
{
    [Theory]
    [InlineData(" 6th   of October! ", "6th of october")]
    [InlineData("٦ أُكْتُوبَر", "6 اكتوبر")]
    [InlineData("إِلْشَّيْخُ زَايِد", "الشيخ زايد")]
    [InlineData("المعاديـ", "المعادي")]
    public void Normalize_StandardizesArabicAndPunctuation(string input, string expected)
    {
        Assert.Equal(expected, EgyptianCityCatalog.Normalize(input));
    }

    [Theory]
    [InlineData("6th of October", "6th-of-october")]
    [InlineData("6 اكتوبر", "6th-of-october")]
    [InlineData("٦ أكتوبر", "6th-of-october")]
    [InlineData("الشيخ زايد", "sheikh-zayed")]
    [InlineData("Sheikh-Zayed City", "sheikh-zayed")]
    public void Resolve_ReturnsCanonicalCityForAliases(string input, string expectedKey)
    {
        Assert.Equal(expectedKey, EgyptianCityCatalog.Resolve(input)?.Key);
    }

    [Fact]
    public void MergeWithDatabaseCities_AddsUnknownAndDoesNotDuplicateKnownAliases()
    {
        var options = EgyptianCityCatalog.MergeWithDatabaseCities(
            ["Sheikh Zayed City", "New Custom City", "New Custom City"]);

        Assert.Single(options, option => option.CanonicalKey == "sheikh-zayed");
        var unknown = Assert.Single(options, option => option.Value == "New Custom City");
        Assert.False(unknown.IsKnown);
        Assert.Equal("New Custom City", unknown.ArabicName);
    }
}
