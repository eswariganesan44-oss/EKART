using EKart.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace EKart.Infrastructure.Persistence;

/// <summary>
/// EF Core DbContext for EKart.
/// Connection string is read from appsettings.json via DI — NOT hardcoded here.
/// The old OnConfiguring() override has been removed to enforce configuration security.
/// </summary>
public partial class EkartDbContext : DbContext
{
    public EkartDbContext(DbContextOptions<EkartDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Cart> Carts { get; set; }
    public virtual DbSet<Cartitem> Cartitems { get; set; }
    public virtual DbSet<Category> Categories { get; set; }
    public virtual DbSet<Order> Orders { get; set; }
    public virtual DbSet<Orderitem> Orderitems { get; set; }
    public virtual DbSet<Payment> Payments { get; set; }
    public virtual DbSet<Product> Products { get; set; }
    public virtual DbSet<Role> Roles { get; set; }
    public virtual DbSet<User> Users { get; set; }
    public virtual DbSet<WishlistItem> Wishlistitems { get; set; }
    public virtual DbSet<Wishlist> Wishlists { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Cart>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("cart_pkey");
            entity.Property(e => e.Createdat).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.HasOne(d => d.User).WithOne(p => p.Cart).HasConstraintName("cart_userid_fkey");
        });

        modelBuilder.Entity<Cartitem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("cartitems_pkey");
            entity.Property(e => e.Quantity).HasDefaultValue(1);
            entity.HasOne(d => d.Cart).WithMany(p => p.Cartitems)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("cartitems_cartid_fkey");
            entity.HasOne(d => d.Product).WithMany(p => p.Cartitems)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("cartitems_productid_fkey");
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("categories_pkey");
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("orders_pkey");
            entity.Property(e => e.Createdat).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.Status).HasDefaultValueSql("'pending'::character varying");
            entity.HasOne(d => d.User).WithMany(p => p.Orders)
                .HasConstraintName("orders_userid_fkey");
        });

        modelBuilder.Entity<Orderitem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("orderitems_pkey");
            entity.HasOne(d => d.Order).WithMany(p => p.Orderitems)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("orderitems_orderid_fkey");
            entity.HasOne(d => d.Product).WithMany(p => p.Orderitems)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("orderitems_productid_fkey");
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("payments_pkey");
            entity.Property(e => e.Paymentstatus).HasDefaultValueSql("'Pending'::character varying");
            entity.HasOne(d => d.Order).WithMany(p => p.Payments)
                .HasConstraintName("payments_orderid_fkey");
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("products_pkey");
            entity.Property(e => e.Createdat).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.Stock).HasDefaultValue(0);
            entity.HasOne(d => d.Category).WithMany(p => p.Products)
                .HasConstraintName("products_categoryid_fkey");
        });

        modelBuilder.Entity<Role>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("roles_pkey");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("users_pkey");
            entity.Property(e => e.Createdat).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.HasOne(d => d.Role).WithMany(p => p.Users)
                .HasConstraintName("users_roleid_fkey");
        });

        modelBuilder.Entity<WishlistItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("wishlistitems_pkey");
            entity.HasOne(d => d.Product).WithMany(p => p.Wishlistitems)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("wishlistitems_productid_fkey");
            entity.HasOne(d => d.Wishlist).WithMany(p => p.Wishlistitems)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("wishlistitems_wishlistid_fkey");
        });

        modelBuilder.Entity<Wishlist>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("wishlist_pkey");
            entity.HasOne(d => d.User).WithOne(p => p.Wishlist)
                .HasConstraintName("wishlist_userid_fkey");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
