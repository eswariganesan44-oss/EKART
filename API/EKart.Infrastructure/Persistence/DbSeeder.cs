using EKart.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace EKart.Infrastructure.Persistence;

/// <summary>
/// Idempotent startup seeder — runs on every app start, only inserts if data does not exist.
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(EkartDbContext context)
    {
        // 1. Seed Roles
        var adminRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Admin");
        if (adminRole == null)
        {
            adminRole = new Role { Name = "Admin" };
            context.Roles.Add(adminRole);
            await context.SaveChangesAsync();
        }

        var userRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "User");
        if (userRole == null)
        {
            userRole = new Role { Name = "User" };
            context.Roles.Add(userRole);
            await context.SaveChangesAsync();
        }

        // 2. Seed Admin User
        var adminEmail = "admin@ekart.com";
        var existingAdmin = await context.Users.FirstOrDefaultAsync(u => u.Email == adminEmail);
        if (existingAdmin == null)
        {
            context.Users.Add(new User
            {
                Name = "System Admin",
                Email = adminEmail,
                Passwordhash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                Roleid = adminRole.Id,
                Createdat = DateTime.UtcNow
            });
        }

        // 3. Seed 5 Standard Users
        for (int i = 1; i <= 5; i++)
        {
            var userEmail = $"user{i}@ekart.com";
            var existingUser = await context.Users.FirstOrDefaultAsync(u => u.Email == userEmail);
            if (existingUser == null)
            {
                context.Users.Add(new User
                {
                    Name = $"Demo User {i}",
                    Email = userEmail,
                    Passwordhash = BCrypt.Net.BCrypt.HashPassword($"User@{i}123"),
                    Roleid = userRole.Id,
                    Createdat = DateTime.UtcNow
                });
            }
        }

        await context.SaveChangesAsync();
    }
}
