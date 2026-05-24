using EKart.Domain.Entities;
using EKart.Domain.Interfaces.Repositories;
using EKart.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EKart.Infrastructure.Repositories;

public class UserRepository : IUserRepository
{
    private readonly EkartDbContext _context;

    public UserRepository(EkartDbContext context)
    {
        _context = context;
    }

    public async Task<User?> GetByEmailAsync(string email)
        => await _context.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == email);

    public async Task<User?> GetByIdWithRoleAsync(int userId)
        => await _context.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == userId);

    public async Task<bool> EmailExistsAsync(string email)
        => await _context.Users.AnyAsync(u => u.Email == email);

    public async Task<User> AddAsync(User user)
    {
        await _context.Users.AddAsync(user);
        return user;
    }
}
