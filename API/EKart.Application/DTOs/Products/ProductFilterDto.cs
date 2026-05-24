namespace EKart.Application.DTOs.Products;

public class ProductFilterDto
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string? Search { get; set; }
    public int? CategoryId { get; set; }
    public string? SortBy { get; set; } // e.g., "price_asc", "price_desc", "name"
}
