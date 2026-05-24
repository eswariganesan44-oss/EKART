using EKart.Domain.Entities;
using EKart.Domain.Interfaces.Repositories;
using EKart.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EKart.Infrastructure.Repositories;

public class ProductRepository : IProductRepository
{
    private readonly EkartDbContext _context;

    public ProductRepository(EkartDbContext context)
    {
        _context = context;
    }

    public async Task<Product?> GetByIdAsync(int id)
        => await _context.Products
            .Include(p => p.Category)
            .FirstOrDefaultAsync(p => p.Id == id);

    public async Task<(IEnumerable<Product> Items, int TotalCount)> GetPagedAsync(
        string? search, int? categoryId, string? sortBy, int pageNumber, int pageSize)
    {
        var query = _context.Products.Include(p => p.Category).AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(p =>
                EF.Functions.ILike(p.Name, $"%{search}%") ||
                (p.Description != null && EF.Functions.ILike(p.Description, $"%{search}%")));

        if (categoryId.HasValue)
            query = query.Where(p => p.Categoryid == categoryId.Value);

        var totalCount = await query.CountAsync();

        query = sortBy switch
        {
            "price_asc"  => query.OrderBy(p => p.Price),
            "price_desc" => query.OrderByDescending(p => p.Price),
            "name"       => query.OrderBy(p => p.Name),
            _            => query.OrderByDescending(p => p.Createdat)
        };

        var items = await query
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return (items, totalCount);
    }

    public async Task<IEnumerable<Product>> GetAllAsync()
        => await _context.Products.Include(p => p.Category).ToListAsync();

    public async Task<Product> AddAsync(Product product)
    {
        await _context.Products.AddAsync(product);
        return product;
    }

    public Task UpdateAsync(Product product)
    {
        _context.Products.Update(product);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Product product)
    {
        _context.Products.Remove(product);
        return Task.CompletedTask;
    }

    /// <summary>
    /// FIX — Race Condition: atomic stock decrement using ExecuteUpdate with
    /// a WHERE stock >= qty guard. If two requests race, only the first succeeds.
    /// The second gets rowsAffected = 0 → caller throws BusinessRuleException.
    /// </summary>
    public async Task<bool> DecrementStockAtomicAsync(int productId, int qty)
    {
        var rowsAffected = await _context.Products
            .Where(p => p.Id == productId && (p.Stock ?? 0) >= qty)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stock, p => (p.Stock ?? 0) - qty));

        return rowsAffected > 0;
    }
}
