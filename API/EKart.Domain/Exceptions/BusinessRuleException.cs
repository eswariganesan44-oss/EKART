namespace EKart.Domain.Exceptions;

/// <summary>
/// Thrown when a business rule is violated (e.g. insufficient stock, empty cart).
/// Maps to HTTP 422 Unprocessable Entity.
/// </summary>
public class BusinessRuleException : Exception
{
    public BusinessRuleException(string message) : base(message) { }
}
