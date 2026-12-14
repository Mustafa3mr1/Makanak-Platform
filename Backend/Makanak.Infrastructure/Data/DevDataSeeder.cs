using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;

namespace Makanak.Infrastructure.Data;

/// <summary>
/// Seeds realistic development data for testing and UI alignment.
/// Documented credentials:
/// - Admin:    admin@makanak.com / Admin@12345
/// - Owners:   owner1..owner4@makanak.com / Owner@12345
/// - Seekers:  seeker1..seeker5@makanak.com / Seeker@12345
/// </summary>
public static class DevDataSeeder
{
    private const string AdminEmail = "admin@makanak.com";
    private const string AdminPassword = "Admin@12345";

    public static async Task SeedAsync(
        ApplicationDbContext context,
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole<long>> roleManager)
    {
        // 0. Ensure Identity roles exist and seed the default Admin (idempotent).
        await EnsureIdentityRolesAsync(roleManager);
        await EnsureDefaultAdminAsync(userManager);

        // Check if database is already seeded
        if (await context.Properties.IgnoreQueryFilters().AnyAsync())
            return;

        // 1. Seed Users (4 Owners + 5 Seekers)
        var owner1 = await CreateUserWithRoleAsync(userManager, "owner1@makanak.com", "Ahmed El-Sayed", UserType.Owner, "+201001112233", "Owner@12345");
        var owner2 = await CreateUserWithRoleAsync(userManager, "owner2@makanak.com", "Mona Mahmoud", UserType.Owner, "+201002223344", "Owner@12345");
        var owner3 = await CreateUserWithRoleAsync(userManager, "owner3@makanak.com", "Tarek Mansour", UserType.Owner, "+201015556677", "Owner@12345");
        var owner4 = await CreateUserWithRoleAsync(userManager, "owner4@makanak.com", "Salma Adel", UserType.Owner, "+201028889900", "Owner@12345");

        var seeker1 = await CreateUserWithRoleAsync(userManager, "seeker1@makanak.com", "Karim Tarek", UserType.Seeker, "+201003334455", "Seeker@12345");
        var seeker2 = await CreateUserWithRoleAsync(userManager, "seeker2@makanak.com", "Nour Hassan", UserType.Seeker, "+201004445566", "Seeker@12345");
        var seeker3 = await CreateUserWithRoleAsync(userManager, "seeker3@makanak.com", "Youssef Nabil", UserType.Seeker, "+201061234567", "Seeker@12345");
        var seeker4 = await CreateUserWithRoleAsync(userManager, "seeker4@makanak.com", "Mariam Samir", UserType.Seeker, "+201097654321", "Seeker@12345");
        var seeker5 = await CreateUserWithRoleAsync(userManager, "seeker5@makanak.com", "Omar Sherif", UserType.Seeker, "+201112223344", "Seeker@12345");

        // 2. Seed 24 Diverse Properties across Egypt
        var p1 = Property.Create(owner1.Id, "Modern Apartment in New Cairo", "Spacious luxury apartment close to AUC, premium finishes, 24/7 security and underground parking.", 3800000m, PropertyType.Apartment, ListingType.Sale, "New Cairo", "South 90th St, Fifth Settlement", 3, 2, 185m, 30.0150m, 31.4920m, Features.Parking | Features.Security | Features.Elevator | Features.Balcony);
        p1.AddImage("https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=900&auto=format&fit=crop");
        p1.AddImage("https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop");
        p1.AddImage("https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&auto=format&fit=crop");

        var p2 = Property.Create(owner1.Id, "Luxury Standalone Villa in Sheikh Zayed", "Private swimming pool, landscaped garden, smart home automation and maid quarters.", 12800000m, PropertyType.Villa, ListingType.Sale, "Sheikh Zayed", "Beverly Hills, Gate 2", 5, 5, 450m, 30.0630m, 30.9570m, Features.Parking | Features.Security | Features.Gym | Features.AirConditioning | Features.Balcony);
        p2.AddImage("https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&auto=format&fit=crop");
        p2.AddImage("https://images.unsplash.com/photo-1613977257363-707ba9348227?w=900&auto=format&fit=crop");

        var p3 = Property.Create(owner1.Id, "Prime Office Space in Downtown", "Commercial office floor, high-speed fiber internet, reception desk and meeting rooms.", 45000m, PropertyType.Office, ListingType.Rent, "Downtown", "Talaat Harb St", 4, 2, 160m, 30.0470m, 31.2380m, Features.Security | Features.Elevator | Features.AirConditioning);
        p3.AddImage("https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&auto=format&fit=crop");
        p3.AddImage("https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop");

        var p4 = Property.Create(owner1.Id, "Modern Duplex with Roof in 6th of October", "Two-level duplex with private rooftop terrace and panoramic city view.", 5500000m, PropertyType.Duplex, ListingType.Sale, "6th of October", "Al Motamayez District", 4, 3, 280m, 29.9730m, 30.9320m, Features.Parking | Features.Balcony | Features.Elevator);
        p4.AddImage("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&auto=format&fit=crop");
        p4.AddImage("https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900&auto=format&fit=crop");

        var p5 = Property.Create(owner1.Id, "Family Townhouse in New Cairo", "Quiet gated compound with clubhouse, private rear garden and kids area.", 8200000m, PropertyType.Townhouse, ListingType.Sale, "New Cairo", "Al Andalus, Compound Square", 4, 4, 320m, 30.0090m, 31.5030m, Features.Parking | Features.Security | Features.Gym | Features.Balcony);
        p5.AddImage("https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=900&auto=format&fit=crop");
        p5.AddImage("https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=900&auto=format&fit=crop");

        var p6 = Property.Create(owner1.Id, "Nile View Apartment in Maadi", "Direct Nile front view, fully furnished, natural wooden flooring and central AC.", 25000m, PropertyType.Apartment, ListingType.Rent, "Maadi", "Corniche El Nile, Sarayat Maadi", 2, 2, 140m, 29.9600m, 31.2580m, Features.Security | Features.AirConditioning | Features.Elevator | Features.Balcony);
        p6.AddImage("https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop");
        p6.AddImage("https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop");

        var p7 = Property.Create(owner2.Id, "Penthouse in New Giza", "Open-plan penthouse with double height living room and private Jacuzzi.", 9500000m, PropertyType.Apartment, ListingType.Sale, "6th of October", "New Giza, District 3", 3, 3, 260m, 30.0210m, 31.0250m, Features.Parking | Features.Security | Features.Gym | Features.Elevator | Features.Balcony);
        p7.AddImage("https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=900&auto=format&fit=crop");
        p7.AddImage("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&auto=format&fit=crop");

        var p8 = Property.Create(owner2.Id, "Executive Villa in El Gouna", "Lagoon-front luxury villa with private boat dock and lush garden.", 18000000m, PropertyType.Villa, ListingType.Sale, "El Gouna", "West Golf Phase 2", 5, 6, 520m, 27.3940m, 33.6760m, Features.Parking | Features.Security | Features.AirConditioning | Features.Balcony);
        p8.AddImage("https://images.unsplash.com/photo-1613977257363-707ba9348227?w=900&auto=format&fit=crop");
        p8.AddImage("https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&auto=format&fit=crop");

        var p9 = Property.Create(owner2.Id, "Commercial Office in Smart Village", "Corporate headquarters floor, central AC, underground parking and conference suite.", 60000m, PropertyType.Office, ListingType.Rent, "Smart Village", "Alexandria Desert Road, Bldg B12", 6, 3, 350m, 30.0750m, 31.0200m, Features.Parking | Features.Security | Features.Elevator | Features.AirConditioning);
        p9.AddImage("https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop");
        p9.AddImage("https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&auto=format&fit=crop");

        var p10 = Property.Create(owner2.Id, "Garden Apartment in Nasr City", "Ground floor apartment with 80 sqm private terrace near City Stars.", 2900000m, PropertyType.Apartment, ListingType.Sale, "Nasr City", "Makram Ebeid St", 3, 2, 170m, 30.0600m, 31.3400m, Features.Parking | Features.Elevator | Features.Balcony);
        p10.AddImage("https://images.unsplash.com/photo-1502005229762-ae1b465ab5c7?w=900&auto=format&fit=crop");
        p10.AddImage("https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop");

        var p11 = Property.Create(owner2.Id, "Cozy Duplex in Heliopolis", "Heritage building, high ceilings, owner paused offers temporarily.", 4700000m, PropertyType.Duplex, ListingType.Sale, "Heliopolis", "Baghdad St, Korba", 3, 2, 210m, 30.0900m, 31.3200m, Features.Elevator | Features.Balcony);
        p11.AddImage("https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&auto=format&fit=crop");
        p11.AddImage("https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=900&auto=format&fit=crop");
        p11.ToggleStatus(PropertyStatus.Pending);

        var p12 = Property.Create(owner2.Id, "Luxury Apartment in Zamalek", "Classic Zamalek residence overlooking Gezira Club, deal finalized.", 7200000m, PropertyType.Apartment, ListingType.Sale, "Zamalek", "26th of July St", 3, 3, 220m, 30.0620m, 31.2190m, Features.Parking | Features.Security | Features.Elevator | Features.Balcony);
        p12.AddImage("https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=900&auto=format&fit=crop");
        p12.AddImage("https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop");
        p12.MarkAsSold();

        var p13 = Property.Create(owner3.Id, "Seafront Villa in North Coast", "Direct Mediterranean beach access in Marassi, fully furnished with infinity pool.", 22500000m, PropertyType.Villa, ListingType.Sale, "North Coast", "Marassi, Sidi Abdel Rahman", 6, 6, 560m, 30.9710m, 28.7820m, Features.Parking | Features.Security | Features.AirConditioning | Features.Balcony | Features.Gym);
        p13.AddImage("https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=900&auto=format&fit=crop");
        p13.AddImage("https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=900&auto=format&fit=crop");

        var p14 = Property.Create(owner3.Id, "Corniche Apartment in Alexandria", "Panoramic sea view in Kafr Abdo / Stanley, modern kitchen and 2 balconies.", 4100000m, PropertyType.Apartment, ListingType.Sale, "Alexandria", "Corniche Rd, Stanley", 3, 2, 195m, 31.2350m, 29.9490m, Features.Security | Features.Elevator | Features.Balcony | Features.AirConditioning);
        p14.AddImage("https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop");
        p14.AddImage("https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop");

        var p15 = Property.Create(owner3.Id, "Corner Townhouse in Madinaty", "B11 group overlooking central park, super lux finishing and private garage.", 7600000m, PropertyType.Townhouse, ListingType.Sale, "New Cairo", "Madinaty, B11", 4, 3, 290m, 30.0880m, 31.6410m, Features.Parking | Features.Security | Features.Balcony | Features.Gym);
        p15.AddImage("https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=900&auto=format&fit=crop");
        p15.AddImage("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&auto=format&fit=crop");

        var p16 = Property.Create(owner3.Id, "Executive Studio for Rent in Zamalek", "Quiet tree-lined street, newly renovated, ideal for expats and executives.", 32000m, PropertyType.Apartment, ListingType.Rent, "Zamalek", "Brazil St, Zamalek", 1, 1, 95m, 30.0650m, 31.2210m, Features.Security | Features.Elevator | Features.AirConditioning);
        p16.AddImage("https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&auto=format&fit=crop");
        p16.AddImage("https://images.unsplash.com/photo-1502005229762-ae1b465ab5c7?w=900&auto=format&fit=crop");
        p16.MarkAsSold();

        var p17 = Property.Create(owner3.Id, "Medical & Admin Office in Nasr City", "Ready-to-move clinic/office unit near Abbas El Akkad with elevator access.", 28000m, PropertyType.Office, ListingType.Rent, "Nasr City", "Abbas El Akkad St", 3, 2, 135m, 30.0560m, 31.3370m, Features.Elevator | Features.AirConditioning | Features.Security);
        p17.AddImage("https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&auto=format&fit=crop");
        p17.AddImage("https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop");

        var p18 = Property.Create(owner3.Id, "Diplomatic Villa in Maadi Degla", "Standalone villa with mature trees, pool, and large reception for entertaining.", 19500000m, PropertyType.Villa, ListingType.Sale, "Maadi", "Road 218, Maadi Degla", 5, 5, 480m, 29.9580m, 31.2780m, Features.Parking | Features.Security | Features.AirConditioning | Features.Balcony);
        p18.AddImage("https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&auto=format&fit=crop");
        p18.AddImage("https://images.unsplash.com/photo-1613977257363-707ba9348227?w=900&auto=format&fit=crop");

        var p19 = Property.Create(owner4.Id, "Sunlit Duplex in Sheikh Zayed", "Double-height living area, private garden, walking distance to Arkan Plaza.", 6900000m, PropertyType.Duplex, ListingType.Sale, "Sheikh Zayed", "Al Karma 4", 4, 3, 265m, 30.0490m, 30.9850m, Features.Parking | Features.Security | Features.Balcony | Features.Gym);
        p19.AddImage("https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900&auto=format&fit=crop");
        p19.AddImage("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&auto=format&fit=crop");

        var p20 = Property.Create(owner4.Id, "Furnished Apartment for Rent in New Cairo", "Move-in ready 3BR apartment in Mivida compound with full clubhouse access.", 42000m, PropertyType.Apartment, ListingType.Rent, "New Cairo", "Mivida, Emaar", 3, 3, 200m, 30.0190m, 31.5250m, Features.Parking | Features.Security | Features.AirConditioning | Features.Gym | Features.Balcony);
        p20.AddImage("https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop");
        p20.AddImage("https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=900&auto=format&fit=crop");

        var p21 = Property.Create(owner4.Id, "Boutique Office in Heliopolis", "Bright corner office space in Roxy, parquet floors and dedicated parking.", 35000m, PropertyType.Office, ListingType.Rent, "Heliopolis", "Al Khalifa Al Maamoun St", 3, 2, 150m, 30.0890m, 31.3120m, Features.Elevator | Features.AirConditioning | Features.Parking);
        p21.AddImage("https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop");

        var p22 = Property.Create(owner4.Id, "Lakeside Townhouse in Palm Hills", "Finished townhouse overlooking artificial lakes, deal closed with verified buyer.", 9100000m, PropertyType.Townhouse, ListingType.Sale, "6th of October", "Palm Hills October", 4, 4, 310m, 30.0140m, 31.0120m, Features.Parking | Features.Security | Features.Gym | Features.Balcony);
        p22.AddImage("https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=900&auto=format&fit=crop");
        p22.AddImage("https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=900&auto=format&fit=crop");
        p22.MarkAsSold();

        var p23 = Property.Create(owner4.Id, "Quiet Family Apartment in Maadi", "Spacious reception, 3 bedrooms, temporarily paused while renovating kitchen.", 3400000m, PropertyType.Apartment, ListingType.Sale, "Maadi", "Degla Square", 3, 2, 175m, 29.9610m, 31.2730m, Features.Elevator | Features.Balcony);
        p23.AddImage("https://images.unsplash.com/photo-1502005229762-ae1b465ab5c7?w=900&auto=format&fit=crop");
        p23.ToggleStatus(PropertyStatus.Pending);

        var p24 = Property.Create(owner4.Id, "Moderated Listing in Downtown", "Hidden by admin moderation for photo verification.", 2600000m, PropertyType.Apartment, ListingType.Sale, "Downtown", "Kasr El Nil St", 2, 1, 130m, 30.0450m, 31.2360m, Features.Elevator);
        p24.AddImage("https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&auto=format&fit=crop");
        p24.SetVisibility(true);

        await context.Properties.AddRangeAsync(
            p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12,
            p13, p14, p15, p16, p17, p18, p19, p20, p21, p22, p23, p24);
        await context.SaveChangesAsync();

        // 3. Seed 14 Offers across all states (Pending, Countered, Accepted, Rejected) + History + Handoff
        // Offer 1: Pending (Round 1) on p1 (seeker1 -> owner1)
        var o1 = Offer.Create(p1.Id, seeker1.Id, 3550000m);
        await context.Offers.AddAsync(o1);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o1.Id, seeker1.Id, NegotiationActionType.Submitted, 3550000m, 1, DateTime.UtcNow.AddHours(-18)));

        // Offer 2: Pending (Round 1) on p1 (seeker3 -> owner1)
        var o2 = Offer.Create(p1.Id, seeker3.Id, 3650000m);
        await context.Offers.AddAsync(o2);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o2.Id, seeker3.Id, NegotiationActionType.Submitted, 3650000m, 1, DateTime.UtcNow.AddHours(-10)));

        // Offer 3: Countered (Round 2) on p2 (seeker1 -> owner1)
        var o3 = Offer.Create(p2.Id, seeker1.Id, 11500000m);
        await context.Offers.AddAsync(o3);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o3.Id, seeker1.Id, NegotiationActionType.Submitted, 11500000m, 1, DateTime.UtcNow.AddHours(-14)));
        o3.Counter(12250000m);
        context.NegotiationHistories.Add(NegotiationHistory.Record(o3.Id, owner1.Id, NegotiationActionType.Countered, 12250000m, 2, DateTime.UtcNow.AddHours(-5)));

        // Offer 4: Countered (Round 2) on p7 (seeker2 -> owner2)
        var o4 = Offer.Create(p7.Id, seeker2.Id, 8800000m);
        await context.Offers.AddAsync(o4);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o4.Id, seeker2.Id, NegotiationActionType.Submitted, 8800000m, 1, DateTime.UtcNow.AddHours(-20)));
        o4.Counter(9200000m);
        context.NegotiationHistories.Add(NegotiationHistory.Record(o4.Id, owner2.Id, NegotiationActionType.Countered, 9200000m, 2, DateTime.UtcNow.AddHours(-7)));

        // Offer 5: Accepted on p12 (Sale) with full Handoff Details (seeker2 -> owner2)
        var o5 = Offer.Create(p12.Id, seeker2.Id, 6800000m);
        await context.Offers.AddAsync(o5);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o5.Id, seeker2.Id, NegotiationActionType.Submitted, 6800000m, 1, DateTime.UtcNow.AddDays(-3)));
        o5.Counter(7050000m);
        context.NegotiationHistories.Add(NegotiationHistory.Record(o5.Id, owner2.Id, NegotiationActionType.Countered, 7050000m, 2, DateTime.UtcNow.AddDays(-2)));
        o5.Accept();
        o5.SetHandoffDetails("Thursday 5:00 PM - 7:00 PM", false, "+201002223344", "Please bring national ID for building security gate.");
        context.NegotiationHistories.Add(NegotiationHistory.Record(o5.Id, seeker2.Id, NegotiationActionType.Accepted, 7050000m, 2, DateTime.UtcNow.AddDays(-1)));

        // Offer 6: Accepted on p16 (Rent) with flexible schedule Handoff (seeker1 -> owner3)
        var o6 = Offer.Create(p16.Id, seeker1.Id, 30000m);
        await context.Offers.AddAsync(o6);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o6.Id, seeker1.Id, NegotiationActionType.Submitted, 30000m, 1, DateTime.UtcNow.AddDays(-2)));
        o6.Accept();
        o6.SetHandoffDetails(null, true, "+201015556677", "Contract signing and key handover at the apartment.");
        context.NegotiationHistories.Add(NegotiationHistory.Record(o6.Id, owner3.Id, NegotiationActionType.Accepted, 30000m, 1, DateTime.UtcNow.AddDays(-1)));

        // Offer 7: Accepted on p22 (Sale) with Handoff (seeker4 -> owner4)
        var o7 = Offer.Create(p22.Id, seeker4.Id, 8900000m);
        await context.Offers.AddAsync(o7);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o7.Id, seeker4.Id, NegotiationActionType.Submitted, 8900000m, 1, DateTime.UtcNow.AddDays(-4)));
        o7.Accept();
        o7.SetHandoffDetails("Saturday 2:00 PM", false, "+201028889900", "Meet at Palm Hills Clubhouse reception.");
        context.NegotiationHistories.Add(NegotiationHistory.Record(o7.Id, owner4.Id, NegotiationActionType.Accepted, 8900000m, 1, DateTime.UtcNow.AddDays(-3)));

        // Offer 8: Rejected on p3 (seeker2 -> owner1)
        var o8 = Offer.Create(p3.Id, seeker2.Id, 30000m);
        await context.Offers.AddAsync(o8);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o8.Id, seeker2.Id, NegotiationActionType.Submitted, 30000m, 1, DateTime.UtcNow.AddHours(-26)));
        o8.Reject();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o8.Id, owner1.Id, NegotiationActionType.Rejected, 30000m, 1, DateTime.UtcNow.AddHours(-22)));

        // Offer 9: Pending on p4 (seeker4 -> owner1)
        var o9 = Offer.Create(p4.Id, seeker4.Id, 5200000m);
        await context.Offers.AddAsync(o9);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o9.Id, seeker4.Id, NegotiationActionType.Submitted, 5200000m, 1, DateTime.UtcNow.AddHours(-9)));

        // Offer 10: Countered on p6 (seeker5 -> owner1)
        var o10 = Offer.Create(p6.Id, seeker5.Id, 21000m);
        await context.Offers.AddAsync(o10);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o10.Id, seeker5.Id, NegotiationActionType.Submitted, 21000m, 1, DateTime.UtcNow.AddHours(-16)));
        o10.Counter(23500m);
        context.NegotiationHistories.Add(NegotiationHistory.Record(o10.Id, owner1.Id, NegotiationActionType.Countered, 23500m, 2, DateTime.UtcNow.AddHours(-6)));

        // Offer 11: Pending on p13 (seeker1 -> owner3)
        var o11 = Offer.Create(p13.Id, seeker1.Id, 21000000m);
        await context.Offers.AddAsync(o11);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o11.Id, seeker1.Id, NegotiationActionType.Submitted, 21000000m, 1, DateTime.UtcNow.AddHours(-3)));

        // Offer 12: Pending on p14 (seeker2 -> owner3)
        var o12 = Offer.Create(p14.Id, seeker2.Id, 3900000m);
        await context.Offers.AddAsync(o12);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o12.Id, seeker2.Id, NegotiationActionType.Submitted, 3900000m, 1, DateTime.UtcNow.AddHours(-4)));

        // Offer 13: Rejected on p19 (seeker3 -> owner4)
        var o13 = Offer.Create(p19.Id, seeker3.Id, 6000000m);
        await context.Offers.AddAsync(o13);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o13.Id, seeker3.Id, NegotiationActionType.Submitted, 6000000m, 1, DateTime.UtcNow.AddDays(-1)));
        o13.Counter(6600000m);
        context.NegotiationHistories.Add(NegotiationHistory.Record(o13.Id, owner4.Id, NegotiationActionType.Countered, 6600000m, 2, DateTime.UtcNow.AddHours(-15)));
        o13.Reject();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o13.Id, seeker3.Id, NegotiationActionType.Rejected, 6600000m, 2, DateTime.UtcNow.AddHours(-11)));

        // Offer 14: Pending on p20 (seeker1 -> owner4)
        var o14 = Offer.Create(p20.Id, seeker1.Id, 38000m);
        await context.Offers.AddAsync(o14);
        await context.SaveChangesAsync();
        context.NegotiationHistories.Add(NegotiationHistory.Record(o14.Id, seeker1.Id, NegotiationActionType.Submitted, 38000m, 1, DateTime.UtcNow.AddHours(-2)));

        await context.SaveChangesAsync();
    }

    private static async Task<ApplicationUser> CreateUserWithRoleAsync(
        UserManager<ApplicationUser> userManager,
        string email,
        string fullName,
        UserType userType,
        string phoneNumber,
        string password)
    {
        var existing = await userManager.FindByEmailAsync(email);
        if (existing is not null)
        {
            if (!await userManager.IsInRoleAsync(existing, userType.ToString()))
                await userManager.AddToRoleAsync(existing, userType.ToString());
            return existing;
        }

        var user = ApplicationUser.Create(email, fullName, userType, phoneNumber);
        var result = await userManager.CreateAsync(user, password);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Failed to seed user '{email}': {errors}");
        }

        await userManager.AddToRoleAsync(user, userType.ToString());
        return user;
    }

    private static async Task EnsureIdentityRolesAsync(RoleManager<IdentityRole<long>> roleManager)
    {
        foreach (var roleName in new[]
                 {
                     nameof(UserType.Owner),
                     nameof(UserType.Seeker),
                     nameof(UserType.Admin)
                 })
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                var roleResult = await roleManager.CreateAsync(new IdentityRole<long>(roleName));
                if (!roleResult.Succeeded)
                {
                    var errors = string.Join("; ", roleResult.Errors.Select(e => e.Description));
                    throw new InvalidOperationException($"Failed to seed Identity role '{roleName}': {errors}");
                }
            }
        }
    }

    private static async Task EnsureDefaultAdminAsync(UserManager<ApplicationUser> userManager)
    {
        var admin = await userManager.FindByEmailAsync(AdminEmail);
        if (admin is null)
        {
            admin = ApplicationUser.Create(AdminEmail, "Makanak Admin", UserType.Admin, "+201000000000");
            var createResult = await userManager.CreateAsync(admin, AdminPassword);
            if (!createResult.Succeeded)
            {
                var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
                throw new InvalidOperationException($"Failed to seed default admin: {errors}");
            }
        }

        if (!await userManager.IsInRoleAsync(admin, nameof(UserType.Admin)))
        {
            await userManager.AddToRoleAsync(admin, nameof(UserType.Admin));
        }
    }
}
