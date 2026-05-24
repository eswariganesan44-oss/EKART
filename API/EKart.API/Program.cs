using System.Text;
using System.Text.Json.Serialization;
using EKart.Application.Interfaces;
using EKart.Application.Services;
using EKart.API.Middleware;
using EKart.Domain.Interfaces;
using EKart.Domain.Interfaces.Repositories;
using EKart.Infrastructure;
using EKart.Infrastructure.Persistence;
using EKart.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

namespace EKartWebsite;

public class Program
{
    public static async Task Main(string[] args)
    {
        // Fix for PostgreSQL timestamp without timezone compatibility
        AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

        var builder = WebApplication.CreateBuilder(args);
        var config  = builder.Configuration;

        // ─── Database ─────────────────────────────────────────────────────────────
        builder.Services.AddDbContext<EkartDbContext>(options =>
            options.UseNpgsql(config.GetConnectionString("DefaultConnection")));

        // ─── Infrastructure: Repositories (scoped — share DbContext per request) ──
        builder.Services.AddScoped<IProductRepository,  ProductRepository>();
        builder.Services.AddScoped<ICartRepository,     CartRepository>();
        builder.Services.AddScoped<IOrderRepository,    OrderRepository>();
        builder.Services.AddScoped<IUserRepository,     UserRepository>();
        builder.Services.AddScoped<IWishlistRepository, WishlistRepository>();

        // ─── Infrastructure: Unit of Work ─────────────────────────────────────────
        builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

        // ─── Infrastructure: Generic Repository (for Category/legacy services) ────
        builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));

        // ─── Application: Business Services ──────────────────────────────────────
        builder.Services.AddScoped<IAuthService,     AuthService>();
        builder.Services.AddScoped<IProductService,  ProductService>();
        builder.Services.AddScoped<ICategoryService, CategoryService>();
        builder.Services.AddScoped<ICartService,     CartService>();
        builder.Services.AddScoped<IWishlistService, WishlistService>();
        builder.Services.AddScoped<IOrderService,    OrderService>();
        builder.Services.AddScoped<IAdminService,    AdminService>();

        // ─── Application: AutoMapper ──────────────────────────────────────────────
        builder.Services.AddAutoMapper(typeof(EKart.Application.Mappings.MappingProfile).Assembly);

        // ─── Web: Controllers + JSON (fix $values reference cycle) ───────────────
        builder.Services.AddControllers()
            .AddJsonOptions(options =>
            {
                // Ignore cycles instead of emitting $id/$values metadata
                options.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
                options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
            });

        builder.Services.AddEndpointsApiExplorer();

        // ─── Web: JWT Authentication ──────────────────────────────────────────────
        builder.Services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey         = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(config["Jwt:Key"]!)),

                    ValidateIssuer   = !string.IsNullOrEmpty(config["Jwt:Issuer"]),
                    ValidIssuer      = config["Jwt:Issuer"],

                    ValidateAudience = !string.IsNullOrEmpty(config["Jwt:Audience"]),
                    ValidAudience    = config["Jwt:Audience"],

                    ValidateLifetime = true,
                    ClockSkew        = TimeSpan.FromMinutes(1)
                };
            });

        builder.Services.AddAuthorization();

        // ─── Web: CORS ────────────────────────────────────────────────────────────
        var allowedOrigins = config.GetSection("AllowedOrigins").Get<string[]>()
            ?? new[] { "http://localhost:5173", "http://localhost:3000" };

        builder.Services.AddCors(options =>
        {
            options.AddPolicy("Frontend", policy =>
                policy.WithOrigins(allowedOrigins)
                      .AllowAnyHeader()
                      .AllowAnyMethod()
                      .AllowCredentials());

            // Development fallback — NEVER use in production
            options.AddPolicy("AllowAll", policy =>
                policy.AllowAnyOrigin()
                      .AllowAnyHeader()
                      .AllowAnyMethod());
        });

        // ─── Web: Swagger with JWT support ────────────────────────────────────────
        builder.Services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title       = "EKart API",
                Version     = "v1",
                Description = "Full-stack e-commerce REST API"
            });

            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name        = "Authorization",
                Type        = SecuritySchemeType.Http,
                Scheme      = "Bearer",
                BearerFormat = "JWT",
                In          = ParameterLocation.Header,
                Description = "Enter your JWT token (without 'Bearer ' prefix)"
            });

            options.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                        {
                            Type = ReferenceType.SecurityScheme,
                            Id   = "Bearer"
                        }
                    },
                    Array.Empty<string>()
                }
            });
        });

        var app = builder.Build();

        // ─── Startup: Database Seeding ────────────────────────────────────────────
        using (var scope = app.Services.CreateScope())
        {
            var services = scope.ServiceProvider;
            try
            {
                var context = services.GetRequiredService<EkartDbContext>();
                await DbSeeder.SeedAsync(context);
            }
            catch (Exception ex)
            {
                var logger = services.GetRequiredService<ILogger<Program>>();
                logger.LogError(ex, "An error occurred while seeding the database.");
            }
        }

        // ─── Middleware Pipeline (ORDER IS CRITICAL) ──────────────────────────────
        app.UseMiddleware<ExceptionMiddleware>();  // 1. Catch all exceptions globally

        var corsPolicy = app.Environment.IsDevelopment() ? "AllowAll" : "Frontend";
        app.UseCors(corsPolicy);                  // 2. CORS headers

        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }

        app.UseHttpsRedirection();                // 3. Redirect HTTP → HTTPS
        app.UseAuthentication();                  // 4. Parse JWT → User.Identity
        app.UseAuthorization();                   // 5. Evaluate [Authorize] attributes
        app.MapControllers();                     // 6. Route to controllers

        await app.RunAsync();
    }
}
