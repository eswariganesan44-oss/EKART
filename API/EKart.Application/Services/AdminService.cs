using EKart.Application.DTOs.Products;
using EKart.Application.Interfaces;

namespace EKart.Application.Services;

/// <summary>
/// AdminService now delegates entirely to IProductService.
/// Previously duplicated product CRUD logic — now removed.
/// Kept for backward compatibility if IAdminService is used elsewhere;
/// consider removing this class in a future cleanup pass.
/// </summary>
public class AdminService : IAdminService
{
    private readonly IProductService _productService;

    public AdminService(IProductService productService)
    {
        _productService = productService;
    }

    public async Task<List<ProductDto>> GetAllAsync()
        => (await _productService.GetAllAsync()).ToList();

    public Task<ProductDto> GetByIdAsync(int id)
        => _productService.GetByIdAsync(id);

    public Task<ProductDto> AddAsync(CreateProductDto dto)
        => _productService.CreateAsync(dto);

    public Task<ProductDto> UpdateAsync(int id, UpdateProductDto dto)
        => _productService.UpdateAsync(id, dto);

    public Task<bool> DeleteAsync(int id)
        => _productService.DeleteAsync(id);
}
