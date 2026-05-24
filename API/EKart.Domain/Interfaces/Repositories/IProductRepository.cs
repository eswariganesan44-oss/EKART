using EKart.Domain.Entities;

namespace EKart.Domain.Interfaces.Repositories;

/// <summary>
/// Specialized repository for Product queries.
/// Keeps EF Core specifics (Include, AsQueryable, ILike) out of Application layer.
/// </summary>
public interface IProductRepository
{
    Task<Product?> GetByIdAsync(int id);
    Task<(IEnumerable<Product> Items, int TotalCount)> GetPagedAsync(
        string? search,
        int? categoryId,
        string? sortBy,
        int pageNumber,
        int pageSize);
    Task<IEnumerable<Product>> GetAllAsync();
    Task<Product> AddAsync(Product product);
    Task UpdateAsync(Product product);
    Task DeleteAsync(Product product);

    /// <summary>
    /// Atomically decrements stock by <paramref name="qty"/> only when stock >= qty.
    /// Returns <c>true</c> on success, <c>false</c> when insufficient stock.
    /// FIX: Prevents race condition where two concurrent orders both pass a read-then-check.
    /// </summary>
    Task<bool> DecrementStockAtomicAsync(int productId, int qty);
}
