using EKart.Domain.Interfaces;
using EKart.Domain.Interfaces.Repositories;
using EKart.Infrastructure.Persistence;

namespace EKart.Infrastructure;

/// <summary>
/// Implements Unit of Work — all repositories share the same DbContext instance
/// so changes are committed atomically in a single SaveChangesAsync() call.
/// </summary>
public class UnitOfWork : IUnitOfWork
{
    private readonly EkartDbContext _context;

    public ICartRepository Carts { get; }
    public IOrderRepository Orders { get; }
    public IProductRepository Products { get; }
    public IUserRepository Users { get; }
    public IWishlistRepository Wishlists { get; }

    public UnitOfWork(
        EkartDbContext context,
        ICartRepository carts,
        IOrderRepository orders,
        IProductRepository products,
        IUserRepository users,
        IWishlistRepository wishlists)
    {
        _context  = context;
        Carts     = carts;
        Orders    = orders;
        Products  = products;
        Users     = users;
        Wishlists = wishlists;
    }

    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        => _context.SaveChangesAsync(cancellationToken);

    public ValueTask DisposeAsync()
        => _context.DisposeAsync();
}
