using EKart.Application.DTOs.Auth;
using EKart.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EKart.Web.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        var result = await _authService.RegisterAsync(dto);
        return Ok(result);
        // ConflictException → 409 handled by ExceptionMiddleware
    }

    [HttpPost("login")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        var response = await _authService.LoginAsync(dto);
        return Ok(response);
        // BusinessRuleException → 422 handled by ExceptionMiddleware
    }

    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public IActionResult GetCurrentUser()
    {
        var userId = User.FindFirst("id")?.Value;
        var name   = User.FindFirst("name")?.Value;
        var email  = User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value;
        var role   = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;

        // BUG-05 FIX: Return 401 if the id claim is missing (malformed token).
        // Previously: int.Parse(userId ?? "0") → silent id=0 → wrong user's data.
        if (userId == null || !int.TryParse(userId, out var parsedId))
            return Unauthorized(new { message = "Invalid or missing user identity claim." });

        return Ok(new { id = parsedId, name, email, role });
    }
}
