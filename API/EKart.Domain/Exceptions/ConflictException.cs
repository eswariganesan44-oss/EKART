namespace EKart.Domain.Exceptions;

/// <summary>
/// Thrown when a uniqueness constraint is violated (e.g. email already in use).
/// Maps to HTTP 409 Conflict.
/// </summary>
public class ConflictException : Exception
{
    public ConflictException(string message) : base(message) { }
}
