using AutoMapper;
using BCrypt.Net;
using EKart.Application.DTOs.Auth;
using EKart.Application.Interfaces;
using EKart.Domain.Constants;
using EKart.Domain.Entities;
using EKart.Domain.Exceptions;
using EKart.Domain.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace EKart.Application.Services;

public class AuthService : IAuthService
{
    private readonly IUnitOfWork _uow;
    private readonly IMapper _mapper;
    private readonly IConfiguration _config;

    public AuthService(IUnitOfWork uow, IMapper mapper, IConfiguration config)
    {
        _uow    = uow;
        _mapper = mapper;
        _config = config;
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto dto)
    {
        var user = await _uow.Users.GetByEmailAsync(dto.Email);

        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.Passwordhash))
            throw new BusinessRuleException("Invalid email or password.");

        return new AuthResponseDto
        {
            Token   = GenerateToken(user),
            Message = "Login successful"
        };
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterDto dto)
    {
        if (await _uow.Users.EmailExistsAsync(dto.Email))
            throw new ConflictException($"An account with email '{dto.Email}' already exists.");

        var user = _mapper.Map<User>(dto);
        user.Passwordhash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
        user.Roleid       = RoleConstants.User; // ← no more magic number

        await _uow.Users.AddAsync(user);
        await _uow.SaveChangesAsync();

        // Re-fetch with role so the token can include the role name
        var savedUser = await _uow.Users.GetByEmailAsync(dto.Email)
            ?? throw new NotFoundException("User", dto.Email);

        return new AuthResponseDto
        {
            Token   = GenerateToken(savedUser),
            Message = "User registered successfully"
        };
    }

    // ─── Private Helpers ────────────────────────────────────────────────────────

    private string GenerateToken(User user)
    {
        var claims = new[]
        {
            new Claim("id",             user.Id.ToString()),
            new Claim("name",           user.Name),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role,  user.Role?.Name ?? RoleConstants.UserName)
        };

        var key   = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer:             _config["Jwt:Issuer"],
            audience:           _config["Jwt:Audience"],
            claims:             claims,
            expires:            DateTime.UtcNow.AddHours(8),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
