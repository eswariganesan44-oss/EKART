namespace EKart.Application.DTOs.Products;

public class ProductDto
{
    public int? Id { get; set; }
    public string? Name { get; set; }
    public string? Description { get; set; }
    public decimal? Price { get; set; }
    public int? CategoryId { get; set; }
    public string? CategoryName { get; set; }  // populated via Include(p => p.Category)
    public int? Stock { get; set; }             // FIX: was string? — must match entity int?
    public string? ImageUrl { get; set; }
}
