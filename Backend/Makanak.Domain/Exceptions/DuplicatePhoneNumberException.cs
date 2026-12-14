namespace Makanak.Domain.Exceptions;

public sealed class DuplicatePhoneNumberException : DomainException
{
    public DuplicatePhoneNumberException(
        string message = "This phone number is already registered to another account.")
        : base(message, "duplicate_phone_number") { }
}
