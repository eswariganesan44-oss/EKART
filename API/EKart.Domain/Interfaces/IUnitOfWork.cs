using EKart.Domain.Interfaces.Repositories;

namespace EKart.Domain.Interfaces;

/// <summary>
/// Unit of Work — coordinates multiple repositories under a single transaction.
/// All repository operations stage changes; one SaveChangesAsync() commits atomically.
/// </summary>
public interface IUnitOfWork : IAsyncDisposable
{
    ICartRepository Carts { get; }
    IOrderRepository Orders { get; }
    IProductRepository Products { get; }
    IUserRepository Users { get; }
    IWishlistRepository Wishlists { get; }

    /// <summary>Persist all staged changes to the database in one transaction.</summary>
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
