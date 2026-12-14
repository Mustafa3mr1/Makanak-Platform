namespace Makanak.Domain.Exceptions;

public class ConcurrencyConflictException : DomainException
{
    public ConcurrencyConflictException(
        string message = "Concurrency conflict: the resource has been modified by another process.")
        : base(message, "concurrency_conflict") { }
}
