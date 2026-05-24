using System;
using System.Collections.Generic;
using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore.Query;

namespace EKart.Domain.Interfaces;

/// <summary>
/// Generic repository contract — implemented by Infrastructure layer.
/// Domain layer defines what it needs; Infrastructure decides how to fulfill it.
/// </summary>
public interface IGenericRepository<T> where T : class
{
    Task<T?> GetByIdAsync(Expression<Func<T, bool>> condition);
    
    // Support for Eager Loading
    Task<T?> GetByIdAsync(
        Expression<Func<T, bool>> condition, 
        Func<IQueryable<T>, IIncludableQueryable<T, object>>? include = null
    );

    Task<List<T>> GetAllAsync();
    
    // Support for Eager Loading
    Task<List<T>> GetAllAsync(
        Func<IQueryable<T>, IIncludableQueryable<T, object>>? include = null
    );

    Task<T> AddAsync(T entity);
    Task Update(T entity);
    Task Delete(T entity);
}
