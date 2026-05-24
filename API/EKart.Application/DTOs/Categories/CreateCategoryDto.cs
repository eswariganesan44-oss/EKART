using System.ComponentModel.DataAnnotations;

namespace EKart.Application.DTOs.Categories;

public class CreateCategoryDto
{
    [Required]
    public string Name { get; set; } = null!;

    public string? Description { get; set; }
}
