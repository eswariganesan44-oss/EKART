using AutoMapper;
using EKart.Application.DTOs.Products;
using EKart.Application.Interfaces;
using EKart.Domain.Entities;
using EKart.Domain.Exceptions;
using EKart.Domain.Interfaces;

namespace EKart.Application.Services;

public class ProductService : IProductService
{
    private readonly IUnitOfWork _uow;
    private readonly IMapper _mapper;

    public ProductService(IUnitOfWork uow, IMapper mapper)
    {
        _uow    = uow;
        _mapper = mapper;
    }

    public async Task<IEnumerable<ProductDto>> GetAllAsync(ProductFilterDto? filter = null)
    {
        if (filter == null)
        {
            var all = await _uow.Products.GetAllAsync();
            return _mapper.Map<IEnumerable<ProductDto>>(all);
        }

        var (items, _) = await _uow.Products.GetPagedAsync(
            filter.Search,
            filter.CategoryId,
            filter.SortBy,
            filter.PageNumber,
            filter.PageSize);

        return _mapper.Map<IEnumerable<ProductDto>>(items);
    }

    public async Task<int> GetTotalCountAsync(ProductFilterDto? filter = null)
    {
        var (_, total) = await _uow.Products.GetPagedAsync(
            filter?.Search,
            filter?.CategoryId,
            filter?.SortBy,
            filter?.PageNumber ?? 1,
            filter?.PageSize ?? int.MaxValue);

        return total;
    }

    public async Task<ProductDto> GetByIdAsync(int id)
    {
        var product = await _uow.Products.GetByIdAsync(id)
            ?? throw new NotFoundException("Product", id);

        return _mapper.Map<ProductDto>(product);
    }

    public async Task<ProductDto> CreateAsync(CreateProductDto dto)
    {
        if (dto.Price <= 0)
            throw new BusinessRuleException("Price must be greater than zero.");

        var product = _mapper.Map<Product>(dto);
        await _uow.Products.AddAsync(product);
        await _uow.SaveChangesAsync();

        return _mapper.Map<ProductDto>(product);
    }

    public async Task<ProductDto> UpdateAsync(int id, UpdateProductDto dto)
    {
        var existing = await _uow.Products.GetByIdAsync(id)
            ?? throw new NotFoundException("Product", id);

        _mapper.Map(dto, existing);
        await _uow.Products.UpdateAsync(existing);
        await _uow.SaveChangesAsync();

        return _mapper.Map<ProductDto>(existing);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var existing = await _uow.Products.GetByIdAsync(id)
            ?? throw new NotFoundException("Product", id);

        await _uow.Products.DeleteAsync(existing);
        await _uow.SaveChangesAsync();
        return true;
    }
}
