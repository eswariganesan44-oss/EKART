using AutoMapper;
using EKart.Application.DTOs.Categories;
using EKart.Application.Interfaces;
using EKart.Domain.Entities;
using EKart.Domain.Exceptions;
using EKart.Domain.Interfaces;

namespace EKart.Application.Services;

public class CategoryService : ICategoryService
{
    private readonly IGenericRepository<Category> _repository;
    private readonly IMapper _mapper;

    public CategoryService(IGenericRepository<Category> repository, IMapper mapper)
    {
        _repository = repository;
        _mapper     = mapper;
    }

    public async Task<IEnumerable<CategoryDto>> GetAllAsync()
    {
        var categories = await _repository.GetAllAsync();
        return _mapper.Map<IEnumerable<CategoryDto>>(categories);
    }

    public async Task<CategoryDto> GetByIdAsync(int id)
    {
        var category = await _repository.GetByIdAsync(x => x.Id == id)
            ?? throw new NotFoundException("Category", id);

        return _mapper.Map<CategoryDto>(category);
    }

    public async Task<CategoryDto> CreateAsync(CreateCategoryDto dto)
    {
        var category = _mapper.Map<Category>(dto);
        var created  = await _repository.AddAsync(category);
        return _mapper.Map<CategoryDto>(created);
    }

    public async Task<CategoryDto> UpdateAsync(int id, UpdateCategoryDto dto)
    {
        var existing = await _repository.GetByIdAsync(x => x.Id == id)
            ?? throw new NotFoundException("Category", id);

        _mapper.Map(dto, existing);
        await _repository.Update(existing);
        return _mapper.Map<CategoryDto>(existing);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var existing = await _repository.GetByIdAsync(x => x.Id == id)
            ?? throw new NotFoundException("Category", id);

        await _repository.Delete(existing);
        return true;
    }
}
