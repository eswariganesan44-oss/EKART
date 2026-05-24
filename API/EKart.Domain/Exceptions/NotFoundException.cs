namespace EKart.Domain.Exceptions;

/// <summary>
/// Thrown when a requested resource does not exist.
/// Maps to HTTP 404 Not Found.
/// </summary>
public class NotFoundException : Exception
{
    public NotFoundException(string entity, object key)
        : base($"{entity} with identifier '{key}' was not found.") { }

    public NotFoundException(string message)
        : base(message) { }
}
