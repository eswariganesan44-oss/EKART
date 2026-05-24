namespace EKart.Domain.Constants;

/// <summary>
/// Centralized role identifiers that match the seeded 'roles' table.
/// Eliminates magic numbers scattered across the codebase.
/// Admin = 1, User = 2 (matches DbSeeder data).
/// </summary>
public static class RoleConstants
{
    public const int Admin = 1;
    public const int User = 2;

    public const string AdminName = "Admin";
    public const string UserName = "User";
}
