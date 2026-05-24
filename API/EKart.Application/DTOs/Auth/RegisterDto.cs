using System.ComponentModel.DataAnnotations;

namespace EKart.Application.DTOs.Auth;

public class RegisterDto
{
    [Required]
    public string Name { get; set; } = null!;

    [Required]
    [EmailAddress]
    public string Email { get; set; } = null!;

    [Required]
    [MinLength(6)]
    public string Password { get; set; } = null!;

    public string? Phone { get; set; }
}
