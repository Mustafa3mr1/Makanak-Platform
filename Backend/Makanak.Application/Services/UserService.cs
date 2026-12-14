using Makanak.Application.Common.Interfaces;
using Makanak.Application.DTOs.Auth;
using Makanak.Domain.Common;
using Makanak.Domain.Exceptions;

namespace Makanak.Application.Services;

public sealed class UserService : IUserService
{
    private readonly IUnitOfWork _unitOfWork;

    public UserService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<UserProfileDto> GetCurrentUserProfileAsync(long userId, CancellationToken cancellationToken = default)
    {
        var user = await _unitOfWork.Users.GetByIdAsync(userId, cancellationToken)
            ?? throw new NotFoundException($"User with Id '{userId}' not found.");

        return new UserProfileDto(
            user.PublicId,
            user.FullName,
            user.Email!,
            user.UserType,
            user.PhoneNumber);
    }

    public async Task<UserProfileDto> UpdateUserProfileAsync(
        long userId,
        UpdateUserProfileRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var user = await _unitOfWork.Users.GetByIdAsync(userId, cancellationToken)
            ?? throw new NotFoundException($"User with Id '{userId}' not found.");

        var normalizedPhone = PhoneNumberNormalizer.NormalizeEgyptianPhone(request.PhoneNumber);
        if (normalizedPhone is not null &&
            await _unitOfWork.Users.ExistsByPhoneNumberAsync(normalizedPhone, userId, cancellationToken))
        {
            throw new DuplicatePhoneNumberException();
        }

        user.UpdateProfile(request.FullName.Trim(), normalizedPhone);
        _unitOfWork.Users.Update(user);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new UserProfileDto(
            user.PublicId,
            user.FullName,
            user.Email!,
            user.UserType,
            user.PhoneNumber);
    }
}
