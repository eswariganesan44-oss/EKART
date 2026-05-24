using System.ComponentModel.DataAnnotations;

namespace EKart.Application.DTOs.Products;

public class UpdateProductDto
{
    [Required]
    public int Id { get; set; }

    public string? Name { get; set; }
    public string? Description { get; set; }
    public decimal? Price { get; set; }
    public int? CategoryId { get; set; }
    public int? Stock { get; set; }
    public string? ImageUrl { get; set; }
}
