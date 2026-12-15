using Microsoft.EntityFrameworkCore;
using Makanak.Application.DTOs.Offers;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Domain.Exceptions;
using Makanak.Infrastructure.Data;
using Makanak.Infrastructure.Repositories;
using Makanak.Application.Services;
using Xunit;

namespace Makanak.Tests;

public class OfferHandoffTests
{
    private static ApplicationDbContext CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase($"OfferHandoffTests_{Guid.NewGuid()}")
            .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        return new ApplicationDbContext(options);
    }

    private static async Task<(ApplicationDbContext Db, ApplicationUser Owner, ApplicationUser Seeker, ApplicationUser Outsider, Property Property, Offer Offer)> SeedOfferAsync()
    {
        var db = CreateInMemoryContext();
        var owner = ApplicationUser.Create("owner@test.com", "Owner User", UserType.Owner, "+201001112233");
        var seeker = ApplicationUser.Create("seeker@test.com", "Seeker User", UserType.Seeker, "+201003334455");
        var outsider = ApplicationUser.Create("outsider@test.com", "Outsider User", UserType.Seeker, "+201009998877");
        db.Users.AddRange(owner, seeker, outsider);
        await db.SaveChangesAsync();

        var property = Property.Create(owner.Id, "Maadi Apartment", "Nice flat", 2_000_000m, PropertyType.Apartment, ListingType.Sale, "Cairo", "St 9", 3, 2, 150m);
        db.Properties.Add(property);
        await db.SaveChangesAsync();

        var offer = Offer.Create(property.Id, seeker.Id, 1_800_000m);
        db.Offers.Add(offer);
        await db.SaveChangesAsync();

        return (db, owner, seeker, outsider, property, offer);
    }

    private static NegotiationService CreateService(ApplicationDbContext db)
    {
        return new NegotiationService(new UnitOfWork(db));
    }

    [Fact]
    public async Task AcceptOffer_WithScheduleAndContact_PersistsAndReturnsHandoffOnlyWhenAccepted()
    {
        var (db, owner, seeker, outsider, _, offer) = await SeedOfferAsync();
        var service = CreateService(db);

        // Before acceptance: handoff fields must be null
        var pendingDetails = await service.GetOfferDetailsAsync(offer.PublicId, seeker.Id);
        Assert.Equal(OfferStatus.Pending, pendingDetails.Status);
        Assert.Null(pendingDetails.OwnerViewingSchedule);
        Assert.Null(pendingDetails.HasFlexibleSchedule);
        Assert.Null(pendingDetails.OwnerContactInfo);
        Assert.Null(pendingDetails.OwnerHandoffNote);

        // Accept with explicit schedule & contact
        var accepted = await service.AcceptOfferAsync(
            offer.PublicId,
            owner.Id,
            new OfferHandoffRequestDto(
                ViewingSchedule: "Sun & Tue 5-7 PM",
                HasFlexibleSchedule: false,
                ContactInfo: "+201099988877",
                HandoffNote: "Ask security at gate 2"));

        Assert.Equal(OfferStatus.Accepted, accepted.Status);
        Assert.Equal("Sun & Tue 5-7 PM", accepted.OwnerViewingSchedule);
        Assert.False(accepted.HasFlexibleSchedule);
        Assert.Equal("+201099988877", accepted.OwnerContactInfo);
        Assert.Equal("Ask security at gate 2", accepted.OwnerHandoffNote);

        // Seeker can now read the handoff details
        var seekerView = await service.GetOfferDetailsAsync(offer.PublicId, seeker.Id);
        Assert.Equal("Sun & Tue 5-7 PM", seekerView.OwnerViewingSchedule);
        Assert.Equal("+201099988877", seekerView.OwnerContactInfo);

        // Non-participant gets 404 (NotFoundException)
        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.GetOfferDetailsAsync(offer.PublicId, outsider.Id));
    }

    [Fact]
    public async Task AcceptOffer_WithEmptyBody_DefaultsContactToOwnerPhoneNumber()
    {
        var (db, owner, seeker, _, _, offer) = await SeedOfferAsync();
        var service = CreateService(db);

        var accepted = await service.AcceptOfferAsync(offer.PublicId, owner.Id, handoff: null);

        Assert.Equal(OfferStatus.Accepted, accepted.Status);
        Assert.Equal("+201001112233", accepted.OwnerContactInfo);
        Assert.Null(accepted.OwnerViewingSchedule);

        var seekerView = await service.GetOfferDetailsAsync(offer.PublicId, seeker.Id);
        Assert.Equal("+201001112233", seekerView.OwnerContactInfo);
    }

    [Fact]
    public async Task UpdateOfferHandoff_AfterSeekerAcceptsCounter_AllowsOwnerToSetSchedule()
    {
        var (db, owner, seeker, outsider, _, offer) = await SeedOfferAsync();
        var service = CreateService(db);

        await service.CounterOfferAsync(offer.PublicId, new CounterOfferRequestDto(1_900_000m), owner.Id);
        var acceptedBySeeker = await service.AcceptOfferAsync(offer.PublicId, seeker.Id);
        Assert.Equal(OfferStatus.Accepted, acceptedBySeeker.Status);
        Assert.Null(acceptedBySeeker.OwnerContactInfo);
        Assert.Null(acceptedBySeeker.OwnerViewingSchedule);
        Assert.False(acceptedBySeeker.HasFlexibleSchedule);

        // Owner updates handoff details after Round 2 acceptance
        var updated = await service.UpdateOfferHandoffAsync(
            offer.PublicId,
            new OfferHandoffRequestDto(
                ViewingSchedule: null,
                HasFlexibleSchedule: true,
                ContactInfo: null,
                HandoffNote: "Call me on WhatsApp anytime"),
            owner.Id);

        Assert.True(updated.HasFlexibleSchedule);
        Assert.Equal("+201001112233", updated.OwnerContactInfo);
        Assert.Equal("Call me on WhatsApp anytime", updated.OwnerHandoffNote);

        // Non-owner / outsider cannot update handoff
        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.UpdateOfferHandoffAsync(offer.PublicId, new OfferHandoffRequestDto(), seeker.Id));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            service.UpdateOfferHandoffAsync(offer.PublicId, new OfferHandoffRequestDto(), outsider.Id));
    }
}
