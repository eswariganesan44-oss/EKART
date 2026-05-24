using System.ComponentModel.DataAnnotations;

namespace EKart.Application.DTOs.Products;

public class CreateProductDto
{
    [Required]
    public string? Name { get; set; }

    [Required]
    public string? Description { get; set; }

    [Required]
    public decimal Price { get; set; }

    public required int CategoryId { get; set; }

    public int? Stock { get; set; }

    public string? ImageUrl { get; set; } = string.Empty;
}
