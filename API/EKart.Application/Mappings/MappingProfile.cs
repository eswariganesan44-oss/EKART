using AutoMapper;
using EKart.Application.DTOs.Cart;
using EKart.Application.DTOs.Categories;
using EKart.Application.DTOs.Orders;
using EKart.Application.DTOs.Products;
using EKart.Application.DTOs.Wishlist;
using EKart.Domain.Entities;

namespace EKart.Application.Mappings;

/// <summary>
/// Central AutoMapper profile for all entity ↔ DTO mappings.
/// Registered via AddAutoMapper(typeof(Program)) — scans all Profile subclasses.
/// </summary>
public class MappingProfile : Profile
{
    public MappingProfile()
    {
        // Products — explicit mappings because entity columns are snake_case
        // but DTO properties are PascalCase (AutoMapper convention handles most,
        // but CategoryName and ImageUrl need explicit source specification)
        CreateMap<Product, ProductDto>()
            .ForMember(dest => dest.ImageUrl,     opt => opt.MapFrom(src => src.Imageurl))
            .ForMember(dest => dest.CategoryName, opt => opt.MapFrom(src => src.Category != null ? src.Category.Name : null));
        CreateMap<ProductDto, Product>()
            .ForMember(dest => dest.Imageurl, opt => opt.MapFrom(src => src.ImageUrl));

        CreateMap<Product, CreateProductDto>()
            .ForMember(dest => dest.ImageUrl, opt => opt.MapFrom(src => src.Imageurl));
        CreateMap<CreateProductDto, Product>()
            .ForMember(dest => dest.Imageurl, opt => opt.MapFrom(src => src.ImageUrl));

        CreateMap<Product, UpdateProductDto>()
            .ForMember(dest => dest.ImageUrl, opt => opt.MapFrom(src => src.Imageurl));
        CreateMap<UpdateProductDto, Product>()
            .ForMember(dest => dest.Imageurl, opt => opt.MapFrom(src => src.ImageUrl));

        // Categories
        CreateMap<Category, CategoryDto>().ReverseMap();
        CreateMap<Category, CreateCategoryDto>().ReverseMap();
        CreateMap<Category, UpdateCategoryDto>().ReverseMap();

        // Cart — explicit because CartItemDto flattens Product navigation fields
        // (Cartitem itself only stores productid + quantity; price/name/image are on Product)
        CreateMap<Cartitem, CartItemDto>()
            .ForMember(dest => dest.ProductId,   opt => opt.MapFrom(src => src.Productid ?? 0))
            .ForMember(dest => dest.ProductName, opt => opt.MapFrom(src => src.Product != null ? src.Product.Name : "Unknown"))
            .ForMember(dest => dest.Price,       opt => opt.MapFrom(src => src.Product != null ? src.Product.Price : 0m))
            .ForMember(dest => dest.ImageUrl,    opt => opt.MapFrom(src => src.Product != null ? src.Product.Imageurl : null));
        CreateMap<CartItemDto, Cartitem>()
            .ForMember(dest => dest.Productid, opt => opt.MapFrom(src => src.ProductId));
        CreateMap<Cart, CartDto>().ReverseMap();

        // Wishlist — custom mapping because WishlistItemDto flattens product fields
        CreateMap<WishlistItem, WishlistItemDto>()
            .ForMember(dest => dest.ProductId, opt => opt.MapFrom(src => src.Product!.Id))
            .ForMember(dest => dest.ProductName, opt => opt.MapFrom(src => src.Product!.Name))
            .ForMember(dest => dest.Price, opt => opt.MapFrom(src => src.Product!.Price))
            .ForMember(dest => dest.ImageUrl, opt => opt.MapFrom(src => src.Product!.Imageurl));

        CreateMap<Wishlist, WishlistDto>().ReverseMap();

        // Orders — explicit mapping because entity field names differ from DTO
        CreateMap<Order, OrderResponseDto>()
            .ForMember(dest => dest.Id,            opt => opt.MapFrom(src => src.Id))
            .ForMember(dest => dest.TotalAmount,   opt => opt.MapFrom(src => src.Totalamount ?? 0))
            .ForMember(dest => dest.Status,        opt => opt.MapFrom(src => src.Status))
            .ForMember(dest => dest.UserId,        opt => opt.MapFrom(src => src.Userid ?? 0))
            .ForMember(dest => dest.CreatedAt,     opt => opt.MapFrom(src => src.Createdat ?? DateTime.UtcNow))
            .ForMember(dest => dest.PaymentMethod, opt => opt.MapFrom(src => src.Paymentmethod))
            .ForMember(dest => dest.Address,       opt => opt.MapFrom(src => src.Address))
            .ForMember(dest => dest.OrderItems,    opt => opt.MapFrom(src => src.Orderitems));
        CreateMap<OrderResponseDto, Order>().ReverseMap();

        // OrderItems — explicit mapping because entity uses nullable fields
        CreateMap<Orderitem, OrderItemDto>()
            .ForMember(dest => dest.ProductId,   opt => opt.MapFrom(src => src.Productid ?? 0))
            .ForMember(dest => dest.ProductName, opt => opt.MapFrom(src => src.Product != null ? src.Product.Name : "Unknown"))
            .ForMember(dest => dest.Quantity,    opt => opt.MapFrom(src => src.Quantity ?? 0))
            .ForMember(dest => dest.Price,       opt => opt.MapFrom(src => src.Price ?? 0));
        CreateMap<OrderItemDto, Orderitem>().ReverseMap();
    }
}
