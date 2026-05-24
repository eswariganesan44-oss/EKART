using EKart.Application.DTOs.Products;

namespace EKart.Application.Interfaces;

public interface IProductService
{
    Task<IEnumerable<ProductDto>> GetAllAsync(ProductFilterDto? filter = null);
    Task<ProductDto> GetByIdAsync(int id);
    Task<ProductDto> CreateAsync(CreateProductDto dto);
    Task<ProductDto> UpdateAsync(int id, UpdateProductDto dto);
    Task<bool> DeleteAsync(int id);
    Task<int> GetTotalCountAsync(ProductFilterDto? filter = null);
}
