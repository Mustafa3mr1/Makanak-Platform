using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Makanak.Application.Common.Interfaces;
using Makanak.Application.DTOs.Auth;
using Makanak.Domain.Common;
using Makanak.Domain.Entities;
using Makanak.Domain.Enums;
using Makanak.Domain.Exceptions;
using Makanak.Infrastructure.Identity;

namespace Makanak.Infrastructure.Services;

/// <summary>
/// Authentication service. Issues real signed JWTs via JwtTokenService.
/// No DbContext injection — uses ASP.NET Core Identity's UserManager only.
/// </summary>
public sealed class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly JwtTokenService _jwtTokenService;
    private readonly IUserRepository _userRepository;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        JwtTokenService jwtTokenService,
        IUserRepository userRepository)
    {
        _userManager = userManager;
        _jwtTokenService = jwtTokenService;
        _userRepository = userRepository;
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request, CancellationToken cancellationToken = default)
    {
        // Enforce: only Owner or Seeker can register via public API
        if (request.UserType != UserType.Owner && request.UserType != UserType.Seeker)
            throw new ForbiddenActionException("Self-registration as Admin is strictly prohibited.");

        var existingUser = await _userManager.FindByEmailAsync(request.Email);
        if (existingUser is not null)
            throw new AuthException($"An account with email '{request.Email}' already exists.");

        var normalizedPhone = PhoneNumberNormalizer.NormalizeEgyptianPhone(request.PhoneNumber);
        if (normalizedPhone is not null &&
            await _userRepository.ExistsByPhoneNumberAsync(normalizedPhone, null, cancellationToken))
        {
            throw new DuplicatePhoneNumberException();
        }

        var user = ApplicationUser.Create(
            email: request.Email,
            fullName: request.FullName,
            userType: request.UserType,
            phoneNumber: normalizedPhone);

        IdentityResult result;
        try
        {
            result = await _userManager.CreateAsync(user, request.Password);
        }
        catch (DbUpdateException ex) when (
            ex.InnerException?.Message.Contains("IX_AspNetUsers_PhoneNumber", StringComparison.OrdinalIgnoreCase) == true)
        {
            throw new DuplicatePhoneNumberException();
        }
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new AuthException($"Registration failed: {errors}");
        }

        var (token, expiresAt) = _jwtTokenService.GenerateToken(user);
        var userProfile = new UserProfileDto(
            user.PublicId,
            user.FullName,
            user.Email!,
            user.UserType,
            user.PhoneNumber);

        return new AuthResponseDto(token, expiresAt, userProfile);
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequestDto request, CancellationToken cancellationToken = default)
    {
        // Generic message prevents user enumeration attacks
        const string invalidCredentialsMessage = "Invalid email or password.";

        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user is null)
            throw new AuthException(invalidCredentialsMessage);

        var passwordValid = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!passwordValid)
            throw new AuthException(invalidCredentialsMessage);

        if (!user.IsActive)
            throw new AuthException("This account has been suspended. Please contact support.");

        var (token, expiresAt) = _jwtTokenService.GenerateToken(user);
        var userProfile = new UserProfileDto(
            user.PublicId,
            user.FullName,
            user.Email!,
            user.UserType,
            user.PhoneNumber);

        return new AuthResponseDto(token, expiresAt, userProfile);
    }
}
