using EKart.Domain.Entities;

namespace EKart.Domain.Interfaces.Repositories;

/// <summary>
/// Specialized repository for User queries.
/// </summary>
public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email);
    Task<User?> GetByIdWithRoleAsync(int userId);
    Task<bool> EmailExistsAsync(string email);
    Task<User> AddAsync(User user);
}
