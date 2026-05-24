using System.ComponentModel.DataAnnotations;

namespace EKart.Application.DTOs.Categories;

public class UpdateCategoryDto
{
    [Required]
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public string? Description { get; set; }
}
