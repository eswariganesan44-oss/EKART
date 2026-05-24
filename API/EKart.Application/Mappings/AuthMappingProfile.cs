using AutoMapper;
using EKart.Application.DTOs.Auth;
using EKart.Domain.Entities;

namespace EKart.Application.Mappings;

public class AuthMappingProfile : Profile
{
    public AuthMappingProfile()
    {
        CreateMap<RegisterDto, User>()
            .ForMember(dest => dest.Passwordhash, opt => opt.Ignore());
    }
}
