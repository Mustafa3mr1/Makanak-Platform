namespace Makanak.Domain.Exceptions;

public sealed class DuplicateEmailException : DomainException
{
    public DuplicateEmailException(
        string message = "An account with this email address already exists.")
        : base(message, "duplicate_email") { }
}
