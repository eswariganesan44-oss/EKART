using System.Net;
using System.Text.Json;
using EKart.Domain.Exceptions;

namespace EKart.API.Middleware;

/// <summary>
/// Global exception handler — catches domain exceptions and maps them to
/// correct HTTP status codes. Removes the need for try/catch in every controller.
///
/// Exception → HTTP Status mapping:
///   NotFoundException        → 404 Not Found
///   BusinessRuleException    → 422 Unprocessable Entity
///   ConflictException        → 409 Conflict
///   Everything else          → 500 Internal Server Error (message hidden in production)
/// </summary>
public class ExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionMiddleware> _logger;
    private readonly IHostEnvironment _env;

    private static readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public ExceptionMiddleware(
        RequestDelegate next,
        ILogger<ExceptionMiddleware> logger,
        IHostEnvironment env)
    {
        _next   = next;
        _logger = logger;
        _env    = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (NotFoundException ex)
        {
            await WriteResponseAsync(context, HttpStatusCode.NotFound, ex.Message);
        }
        catch (BusinessRuleException ex)
        {
            await WriteResponseAsync(context, HttpStatusCode.UnprocessableEntity, ex.Message);
        }
        catch (ConflictException ex)
        {
            await WriteResponseAsync(context, HttpStatusCode.Conflict, ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception: {Message}", ex.Message);

            var message = _env.IsDevelopment()
                ? ex.Message
                : "An unexpected error occurred. Please try again later.";

            await WriteResponseAsync(context, HttpStatusCode.InternalServerError, message,
                _env.IsDevelopment() ? ex.StackTrace : null);
        }
    }

    private static async Task WriteResponseAsync(
        HttpContext context,
        HttpStatusCode statusCode,
        string message,
        string? detail = null)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode  = (int)statusCode;

        var body = detail != null
            ? new { statusCode = (int)statusCode, message, detail }
            : (object)new { statusCode = (int)statusCode, message };

        await context.Response.WriteAsync(JsonSerializer.Serialize(body, _jsonOptions));
    }
}
