using EKart.Domain.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace EKart.Web.Controllers;

/// <summary>
/// Base controller with shared helpers for authenticated endpoints.
/// All controllers that need the current user's ID should inherit this.
/// </summary>
[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    /// <summary>
    /// Safely extracts the user ID from the JWT "id" claim.
    /// FIX #6: Replaces the null-bang operator pattern:
    ///   int.Parse(User.FindFirst("id")!.Value)  ← throws NullReferenceException
    /// with a graceful BusinessRuleException → 422 via ExceptionMiddleware.
    /// </summary>
    protected int GetUserId()
    {
        var claim = User.FindFirst("id")?.Value;
        if (!int.TryParse(claim, out var userId))
            throw new BusinessRuleException("User identity could not be resolved. Please log in again.");
        return userId;
    }
}
