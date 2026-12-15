using Makanak.Application.Common.Interfaces;
using Makanak.Application.Common.Models;
using Makanak.Application.Common;
using Makanak.Application.DTOs.Properties;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Domain.Exceptions;

namespace Makanak.Application.Services;

/// <summary>
/// Property management service.
/// Uses Unit of Work and Repository abstractions; zero DbContext leakage into Application layer.
/// IDOR safe: not-owner lookups on non-available properties return 404.
/// </summary>
public sealed class PropertyService : IPropertyService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IFileStorageService _fileStorageService;

    public PropertyService(
        IUnitOfWork unitOfWork,
        IFileStorageService fileStorageService)
    {
        _unitOfWork = unitOfWork;
        _fileStorageService = fileStorageService;
    }

    public async Task<PropertyDetailsDto> CreatePropertyAsync(
        CreatePropertyRequestDto request,
        long ownerInternalId,
        CancellationToken cancellationToken = default)
    {
        var features = ParseFeatures(request.Features);

        var property = Property.Create(
            ownerId: ownerInternalId,
            title: request.Title,
            description: request.Description,
            price: request.Price,
            propertyType: request.PropertyType,
            listingType: request.ListingType,
            city: CanonicalizeCity(request.City),
            address: request.Address,
            bedrooms: request.Bedrooms,
            bathrooms: request.Bathrooms,
            areaSqm: request.AreaSqm,
            latitude: request.Latitude,
            longitude: request.Longitude,
            features: features);

        await _unitOfWork.Properties.AddAsync(property, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var owner = await _unitOfWork.Users.GetByIdAsync(ownerInternalId, cancellationToken);

        return MapToDetailsDto(property, owner?.FullName ?? string.Empty, owner?.PublicId ?? Guid.Empty, callerIsOwner: true);
    }

    public async Task<PropertyDetailsDto?> GetPropertyByPublicIdAsync(
        Guid publicId,
        long? callerInternalId = null,
        bool callerIsAdmin = false,
        CancellationToken cancellationToken = default)
    {
        var property = await _unitOfWork.Properties.GetByPublicIdWithImagesAndOwnerAsync(publicId, cancellationToken);
        if (property == null || property.IsDeleted)
            return null;

        bool callerIsOwner = callerInternalId.HasValue && property.OwnerId == callerInternalId.Value;

        // Available and Sold visible properties are public. Pending, hidden, or suspended-owner properties -> 404 for non-owners.
        bool isPubliclyVisible = (property.Status == PropertyStatus.Available || property.Status == PropertyStatus.Sold)
            && !property.IsHidden
            && property.Owner.IsActive;
        if (!isPubliclyVisible && !callerIsOwner && !callerIsAdmin)
            return null;

        return MapToDetailsDto(
            property,
            property.Owner?.FullName ?? string.Empty,
            property.Owner?.PublicId ?? Guid.Empty,
            callerIsOwner);
    }

    public async Task<PagedResult<PropertyListItemDto>> GetPropertiesAsync(
        PropertyFilterQueryDto filter,
        CancellationToken cancellationToken = default)
    {
        IReadOnlyList<string>? cityAliases = null;
        if (!string.IsNullOrWhiteSpace(filter.City) && EgyptianCityCatalog.Resolve(filter.City) is null)
        {
            var storedCities = await _unitOfWork.Properties.GetDistinctCitiesAsync(cancellationToken);
            cityAliases = EgyptianCityCatalog.ResolveStoredCityVariants(filter.City, storedCities);
        }

        return await _unitOfWork.Properties.GetPagedListAsync(filter, cancellationToken, cityAliases);
    }

    public async Task<IReadOnlyList<CityOptionDto>> GetCitiesAsync(CancellationToken cancellationToken = default)
    {
        var databaseCities = await _unitOfWork.Properties.GetDistinctCitiesAsync(cancellationToken);
        return EgyptianCityCatalog.MergeWithDatabaseCities(databaseCities);
    }

    public async Task<PagedResult<PropertyListItemDto>> GetOwnerPropertiesAsync(
        long ownerInternalId,
        PropertyStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Properties.GetOwnerPropertiesAsync(ownerInternalId, status, page, pageSize, cancellationToken);
    }

    public async Task<PropertyDetailsDto> UpdatePropertyAsync(
        Guid publicId,
        UpdatePropertyRequestDto request,
        long ownerInternalId,
        CancellationToken cancellationToken = default)
    {
        var property = await _unitOfWork.Properties.GetByPublicIdWithImagesAndOwnerAsync(publicId, cancellationToken);
        if (property == null || property.OwnerId != ownerInternalId)
        {
            throw new NotFoundException($"Property '{publicId}' not found.");
        }

        var currentToken = Convert.ToBase64String(property.RowVersion);
        if (!string.Equals(currentToken, request.RowVersion, StringComparison.Ordinal))
        {
            throw new ConcurrencyConflictException("Concurrency conflict: the property has been modified by another process.");
        }

        var features = ParseFeatures(request.Features);

        property.Update(
            title: request.Title,
            description: request.Description,
            price: request.Price,
            propertyType: request.PropertyType,
            listingType: request.ListingType,
            city: CanonicalizeCity(request.City),
            address: request.Address,
            bedrooms: request.Bedrooms,
            bathrooms: request.Bathrooms,
            areaSqm: request.AreaSqm,
            latitude: request.Latitude,
            longitude: request.Longitude,
            features: features,
            newStatus: request.Status);

        _unitOfWork.Properties.Update(property);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDetailsDto(
            property,
            property.Owner?.FullName ?? string.Empty,
            property.Owner?.PublicId ?? Guid.Empty,
            callerIsOwner: true);
    }

    public async Task<PropertyDetailsDto> ReopenPropertyAsync(
        Guid publicId,
        long ownerInternalId,
        CancellationToken cancellationToken = default)
    {
        PropertyDetailsDto? result = null;

        await _unitOfWork.ExecuteTransactionAsync(async () =>
        {
            var property = await _unitOfWork.Properties.GetByPublicIdWithImagesAndOwnerAsync(publicId, cancellationToken);
            if (property == null || property.OwnerId != ownerInternalId)
            {
                throw new NotFoundException($"Property '{publicId}' not found.");
            }

            property.Reopen();

            var acceptedOffers = await _unitOfWork.Offers.GetAcceptedOffersByPropertyIdAsync(property.Id, cancellationToken);
            foreach (var offer in acceptedOffers)
            {
                offer.CancelAcceptedDeal();
                _unitOfWork.Offers.Update(offer);

                var history = NegotiationHistory.Record(
                    offerId: offer.Id,
                    actionByUserId: ownerInternalId,
                    actionType: NegotiationActionType.Rejected,
                    proposedPrice: offer.CounterPrice ?? offer.InitialPrice,
                    roundNumber: offer.RoundNumber);

                _unitOfWork.NegotiationHistories.Add(history);
            }

            _unitOfWork.Properties.Update(property);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            result = MapToDetailsDto(
                property,
                property.Owner?.FullName ?? string.Empty,
                property.Owner?.PublicId ?? Guid.Empty,
                callerIsOwner: true);
        }, cancellationToken);

        return result!;
    }

    public async Task SoftDeletePropertyAsync(
        Guid publicId,
        long ownerInternalId,
        CancellationToken cancellationToken = default)
    {
        var property = await _unitOfWork.Properties.GetByPublicIdAsync(publicId, cancellationToken);
        if (property == null || property.OwnerId != ownerInternalId)
        {
            throw new NotFoundException($"Property '{publicId}' not found.");
        }

        property.SoftDelete();
        _unitOfWork.Properties.Update(property);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<PropertyImageItemDto>> AddImagesAsync(
        Guid propertyPublicId,
        IReadOnlyList<(Stream Stream, string Extension)> files,
        long ownerInternalId,
        CancellationToken cancellationToken = default)
    {
        var property = await _unitOfWork.Properties.GetByPublicIdWithImagesAsync(propertyPublicId, cancellationToken);
        if (property == null || property.OwnerId != ownerInternalId)
        {
            throw new NotFoundException($"Property '{propertyPublicId}' not found.");
        }

        if (property.Images.Count + files.Count > 10)
        {
            throw new DomainException("A property cannot have more than 10 images in total.", "validation_failed");
        }

        var folder = $"uploads/properties/{property.PublicId}";
        var addedImages = new List<PropertyImage>();

        foreach (var file in files)
        {
            var relativeUrl = await _fileStorageService.SaveFileAsync(file.Stream, file.Extension, folder, cancellationToken);
            var image = property.AddImage(relativeUrl);
            addedImages.Add(image);
        }

        _unitOfWork.Properties.Update(property);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return property.Images
            .Select(i => new PropertyImageItemDto(i.PublicId, i.ImageUrl, i.IsPrimary))
            .ToList();
    }

    public async Task<PropertyImageItemDto> SetPrimaryImageAsync(
        Guid propertyPublicId,
        Guid imagePublicId,
        long ownerInternalId,
        CancellationToken cancellationToken = default)
    {
        var property = await _unitOfWork.Properties.GetByPublicIdWithImagesAsync(propertyPublicId, cancellationToken);
        if (property == null || property.OwnerId != ownerInternalId)
        {
            throw new NotFoundException($"Property '{propertyPublicId}' not found.");
        }

        property.SetPrimaryImage(imagePublicId);
        _unitOfWork.Properties.Update(property);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var primary = property.Images.First(i => i.PublicId == imagePublicId);
        return new PropertyImageItemDto(primary.PublicId, primary.ImageUrl, primary.IsPrimary);
    }

    public async Task DeleteImageAsync(
        Guid propertyPublicId,
        Guid imagePublicId,
        long ownerInternalId,
        CancellationToken cancellationToken = default)
    {
        var property = await _unitOfWork.Properties.GetByPublicIdWithImagesAsync(propertyPublicId, cancellationToken);
        if (property == null || property.OwnerId != ownerInternalId)
        {
            throw new NotFoundException($"Property '{propertyPublicId}' not found.");
        }

        var targetImage = property.Images.FirstOrDefault(i => i.PublicId == imagePublicId)
            ?? throw new NotFoundException($"Image '{imagePublicId}' not found on property.");

        var imageUrl = targetImage.ImageUrl;

        property.RemoveImage(imagePublicId);
        _unitOfWork.Properties.Update(property);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        await _fileStorageService.DeleteFileAsync(imageUrl, cancellationToken);
    }

    private static PropertyDetailsDto MapToDetailsDto(
        Property property,
        string ownerFullName,
        Guid ownerPublicId,
        bool callerIsOwner)
    {
        var images = property.Images
            .Select(i => new PropertyImageItemDto(i.PublicId, i.ImageUrl, i.IsPrimary))
            .ToList();

        var primaryImage = images.FirstOrDefault(i => i.IsPrimary)?.Url
            ?? images.FirstOrDefault()?.Url;

        var featuresList = GetFeatureStrings(property.Features);

        return new PropertyDetailsDto(
            PublicId: property.PublicId,
            Title: property.Title,
            Price: property.Price,
            ListingType: property.ListingType,
            PropertyType: property.PropertyType,
            Status: property.Status,
            City: property.City,
            Bedrooms: property.Bedrooms,
            Bathrooms: property.Bathrooms,
            AreaSqm: property.AreaSqm,
            PrimaryImageUrl: primaryImage,
            CreatedAt: property.CreatedAt,
            Description: property.Description,
            Address: property.Address,
            Latitude: property.Latitude,
            Longitude: property.Longitude,
            Features: featuresList,
            Images: images,
            Owner: new PropertyOwnerDto(ownerPublicId, ownerFullName),
            RowVersion: callerIsOwner ? Convert.ToBase64String(property.RowVersion) : null,
            IsHidden: property.IsHidden
        );
    }

    private static string CanonicalizeCity(string city) =>
        EgyptianCityCatalog.Resolve(city)?.EnglishName ?? city.Trim();

    private static Features ParseFeatures(IReadOnlyList<string>? features)
    {
        if (features == null || features.Count == 0)
            return Features.None;

        var result = Features.None;
        foreach (var f in features)
        {
            if (Enum.TryParse<Features>(f, ignoreCase: true, out var parsed))
            {
                result |= parsed;
            }
        }
        return result;
    }

    private static IReadOnlyList<string> GetFeatureStrings(Features features)
    {
        var list = new List<string>();
        foreach (Features f in Enum.GetValues(typeof(Features)))
        {
            if (f != Features.None && features.HasFlag(f))
            {
                list.Add(f.ToString());
            }
        }
        return list;
    }
}
