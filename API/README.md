# 🛒 EKart Website — ASP.NET Core Web API

A full-featured **E-Commerce REST API** built with **ASP.NET Core 8**, **Entity Framework Core**, and **PostgreSQL**. It handles user authentication (JWT), product and category management, shopping cart, and wishlist features.

---

## 📁 Project Structure Overview

```
EKartWebsiteSolution/
│
├── EKartWebsiteSolution.sln          ← Visual Studio Solution file
│
└── EKartWebsite/                     ← Main ASP.NET Core Web API project
    │
    ├── Program.cs                    ← App entry point & service registration
    ├── appsettings.json              ← DB connection string + JWT config
    ├── appsettings.Development.json  ← Dev-only overrides (logging level)
    ├── EKartWebsite.csproj           ← NuGet packages & target framework
    ├── EKartWebsite.http             ← HTTP test requests (VS Code REST client)
    │
    ├── Properties/
    │   └── launchSettings.json       ← Dev server URLs (port 5043 / 7183)
    │
    ├── ApplicationDbContext/
    │   └── EkartDbContext.cs         ← EF Core DbContext (all tables mapped)
    │
    ├── Models/                       ← Entity/database models (11 tables)
    │   ├── User.cs
    │   ├── Role.cs
    │   ├── Product.cs
    │   ├── Category.cs
    │   ├── Cart.cs
    │   ├── Cartitem.cs
    │   ├── Order.cs
    │   ├── Orderitem.cs
    │   ├── Payment.cs
    │   ├── Wishlist.cs
    │   └── Whishlistitem.cs
    │
    ├── DTO/                          ← Data Transfer Objects (API shapes)
    │   ├── Auth/
    │   │   ├── LoginDto.cs
    │   │   ├── RegisterDto.cs
    │   │   └── AuthResponseDto.cs
    │   ├── Product/
    │   │   ├── ProductDto.cs
    │   │   ├── CreateProductDto.cs
    │   │   └── UpdateProductDto.cs
    │   ├── Category/
    │   │   ├── CategoryDto.cs
    │   │   ├── CreateCategoryDto.cs
    │   │   └── UpdateCategoryDto.cs
    │   ├── Cart/
    │   │   ├── CartDto.cs
    │   │   └── AddToCartDto.cs
    │   ├── CartItem/
    │   │   └── CartItemDto.cs
    │   ├── Wishlist/
    │   │   └── WishlistDto.cs
    │   ├── WhishlistItem/
    │   │   └── WhishlistItemDto.cs
    │   ├── Order/
    │   ├── OrderItem/
    │   ├── Payment/
    │   ├── Role/
    │   └── User/
    │
    ├── Repository/                   ← Generic data-access layer
    │   ├── IGenericRepository.cs     ← Interface (contract)
    │   └── GenericRepository.cs     ← Implementation using EF Core
    │
    ├── Services/                     ← Business logic layer
    │   ├── AuthService/
    │   │   ├── IAuthService.cs
    │   │   └── AuthService.cs
    │   ├── ProductService/
    │   │   ├── IProductService.cs
    │   │   └── ProductService.cs
    │   ├── Categories/
    │   │   ├── ICategoryService.cs
    │   │   └── CategoryService.cs
    │   ├── CartService/
    │   │   ├── ICartService.cs
    │   │   └── CartService.cs
    │   └── WishListService/
    │       ├── IWishlistService.cs
    │       └── WishlistService.cs
    │
    ├── Controllers/                  ← HTTP endpoints (REST API)
    │   ├── AuthController.cs
    │   ├── ProductController.cs
    │   ├── CategoryController.cs
    │   ├── CartController.cs
    │   └── WishlistController.cs
    │
    ├── Common/                       ← AutoMapper profiles
    │   ├── MappinProfie.cs
    │   └── AuthMappingProfile.cs
    │
    └── Migrations/                   ← EF Core database migration files
```

---

## 🗄️ Database Schema

The application uses **PostgreSQL** (`ekart` database). EF Core manages the schema via code-first migrations.

| Table           | Purpose                                   |
|-----------------|-------------------------------------------|
| `users`         | User accounts (name, email, password hash)|
| `roles`         | Role definitions (e.g., Admin = 1, User = 2) |
| `products`      | Product catalog (name, price, stock, image) |
| `categories`    | Product categories                        |
| `cart`          | One cart per user (created on first add)  |
| `cartitems`     | Items inside a cart (product + quantity)  |
| `orders`        | User orders (status, total, address)      |
| `orderitems`    | Individual items within an order          |
| `payments`      | Payment records linked to orders          |
| `wishlist`      | One wishlist per user                     |
| `whishlistitems`| Items saved to wishlist                   |

### Entity Relationships

```
User (1) ──── (1) Cart ──── (many) CartItem ──── (many) Product
User (1) ──── (many) Order ──── (many) OrderItem ──── (many) Product
User (1) ──── (1) Wishlist ──── (many) WishlistItem ──── (many) Product
Role (1) ──── (many) User
Category (1) ──── (many) Product
Order (1) ──── (many) Payment
```

---

## ⚙️ Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| ASP.NET Core | 8.0 | Web framework |
| Entity Framework Core | 8.0 | ORM / database access |
| Npgsql (EF PostgreSQL) | 8.0 | PostgreSQL driver |
| AutoMapper | 12.0.1 | Model ↔ DTO mapping |
| BCrypt.Net-Next | 4.0 | Password hashing |
| JWT Bearer Auth | 8.0 | Authentication tokens |
| Swashbuckle (Swagger) | 6.6.2 | API documentation UI |

---

## 📄 File-by-File Explanation

---

### 🔧 `Program.cs` — Application Entry Point

**Purpose:** The startup file. Registers all services (DI container) and configures the HTTP request pipeline.

**What it does:**
- Connects EF Core to PostgreSQL using the connection string from `appsettings.json`
- Registers all services with **Scoped** lifetime:
  - `IGenericRepository<>` → `GenericRepository<>` (open generic)
  - `IProductService` → `ProductService`
  - `ICategoryService` → `CategoryService`
  - `ICartService` → `CartService`
  - `IAuthService` → `AuthService`
  - `IWishlistService` → `WishlistService`
- Configures **JWT Bearer Authentication** using `Jwt:Key` from config
- Configures **Swagger UI** with Bearer token support (so you can test protected APIs)
- Sets up **CORS** to allow requests from `http://localhost:3000` (React frontend)
- Builds the pipeline: CORS → HTTPS redirect → Authentication → Authorization → Controllers

**When it hits:** Once, when the app starts. It's not an HTTP endpoint.

---

### ⚙️ `appsettings.json` — Configuration File

**Purpose:** Central config file for environment-specific settings.

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=ekart;Username=postgres;Password=4688"
  },
  "Jwt": {
    "Key": "ThisIsASecretKeyForJwtTokenGeneration"
  }
}
```

**When it hits:** Read once at startup by `Program.cs` and services that inject `IConfiguration`.

> ⚠️ **Security Note:** Move the JWT key and DB password to environment variables or a secrets manager before production.

---

### 🗃️ `ApplicationDbContext/EkartDbContext.cs` — Database Context

**Purpose:** The bridge between C# code and the PostgreSQL database. It's EF Core's `DbContext`.

**What it does:**
- Defines `DbSet<T>` properties for each table (`Carts`, `Products`, `Users`, etc.)
- `OnModelCreating()` configures table relationships, primary keys, foreign keys, and default values:
  - `Cart.Createdat` defaults to `CURRENT_TIMESTAMP`
  - `CartItem.Quantity` defaults to `1`
  - `Order.Status` defaults to `'pending'`
  - `Payment.Paymentstatus` defaults to `'Pending'`
  - Cascade deletes on `CartItem` when `Cart` is deleted
  - Cascade deletes on `WishlistItem` when `Wishlist` is deleted

**When it hits:** Every time any database operation is performed (add, get, update, delete). It is injected via DI into `GenericRepository` and also directly into `CartService` and `WishlistService` for complex queries with `.Include()`.

---

### 📦 Models (Domain Entities)

Each model maps to a PostgreSQL table using EF Core Data Annotations.

#### `User.cs`
- Maps to table `users`
- Fields: `Id`, `Name`, `Email`, `Passwordhash`, `Phone`, `Roleid`, `Createdat`
- Email is unique (index)
- Navigations: one `Cart`, one `Wishlist`, many `Orders`, one `Role`
- **When it hits:** Registration, login, and any action that needs user identity.

#### `Role.cs`
- Maps to table `roles`
- Defines user roles (1 = Admin, 2 = Regular User by convention in `AuthService`)
- **When it hits:** During user creation (role assignment) and JWT token generation.

#### `Product.cs`
- Maps to table `products`
- Fields: `Id`, `Name`, `Description`, `Price`, `Stock`, `Categoryid`, `Imageurl`, `Createdat`
- Navigations: one `Category`, many `CartItems`, many `OrderItems`, many `WishlistItems`
- **When it hits:** Every product CRUD request and when cart/wishlist items are loaded.

#### `Category.cs`
- Maps to table `categories`
- Fields: `Id`, `Name`
- Navigation: many `Products`
- **When it hits:** Category CRUD operations.

#### `Cart.cs`
- Maps to table `cart`
- One cart per user (unique index on `Userid`)
- Navigation: many `CartItems`
- **When it hits:** When a user first adds a product to cart, or views/modifies their cart.

#### `Cartitem.cs`
- Maps to table `cartitems`
- Fields: `Id`, `Cartid`, `Productid`, `Quantity`
- Default `Quantity` = 1
- Cascade deletes when parent `Cart` is deleted
- **When it hits:** Add/update/remove cart operations.

#### `Order.cs`
- Maps to table `orders`
- Fields: `Id`, `Userid`, `Totalamount`, `Status`, `Paymentmethod`, `Address`, `Createdat`
- Default `Status` = `'pending'`
- **When it hits:** Order creation and management (not yet wired to a controller, model is ready).

#### `Orderitem.cs`
- Maps to table `orderitems`
- Fields: `Id`, `Orderid`, `Productid`, `Quantity`, `Price`
- Cascade deletes when parent `Order` is deleted
- **When it hits:** When order details are created/fetched.

#### `Payment.cs`
- Maps to table `payments`
- Fields: `Id`, `Orderid`, `Amount`, `Paymentstatus`, `Paymentmethod`, `Createdat`
- Default `Paymentstatus` = `'Pending'`
- **When it hits:** Payment recording (model and DB table ready, controller not yet implemented).

#### `Wishlist.cs`
- Maps to table `wishlist`
- One wishlist per user
- Navigation: many `WishlistItems`
- **When it hits:** When a user views or modifies wishlist.

#### `Whishlistitem.cs`
- Maps to table `whishlistitems`
- Fields: `Id`, `Whishlistid`, `Productid`
- Cascade deletes when parent `Wishlist` is deleted
- **When it hits:** Add/remove wishlist item operations.

---

### 📨 DTOs — Data Transfer Objects

DTOs are what the API **accepts** (request body) or **returns** (response body). They prevent exposing raw database models directly.

#### Auth DTOs (`DTO/Auth/`)
| File | Purpose | Fields |
|------|---------|--------|
| `RegisterDto.cs` | Request body for `POST /api/auth/register` | Name, Email, Password, Phone |
| `LoginDto.cs` | Request body for `POST /api/auth/login` | Email, Password |
| `AuthResponseDto.cs` | Response for login and register | Token, Message |

#### Product DTOs (`DTO/Product/`)
| File | Purpose | Fields |
|------|---------|--------|
| `ProductDto.cs` | Response shape for products | id, name, description, stock, price, categoryId, imageUrl |
| `CreateProductDto.cs` | Request body to create a product | name, description, price, stock, categoryId, imageUrl |
| `UpdateProductDto.cs` | Request body to update a product | Id + same fields as Create |

#### Category DTOs (`DTO/Category/`)
| File | Purpose |
|------|---------|
| `CategoryDto.cs` | Response for a category |
| `CreateCategoryDto.cs` | Request body to create |
| `UpdateCategoryDto.cs` | Request body to update |

#### Cart DTOs (`DTO/Cart/`, `DTO/CartItem/`)
| File | Purpose | Fields |
|------|---------|--------|
| `AddToCartDto.cs` | Request body to add to cart | ProductId, Quantity |
| `CartDto.cs` | Response — full cart with items | CartId, CartItems list |
| `CartItemDto.cs` | Individual cart item in response | ProductId, ProductName, Quantity, Price |

#### Wishlist DTOs (`DTO/Wishlist/`, `DTO/WhishlistItem/`)
| File | Purpose | Fields |
|------|---------|--------|
| `WishlistDto.cs` | Response — full wishlist | WishlistId, Items list |
| `WhishlistItemDto.cs` | Individual wishlist item | ProductId, ProductName, Price |

---

### 🗂️ Repository Layer

#### `Repository/IGenericRepository.cs` — Repository Interface

**Purpose:** Defines the data-access contract. Any service that wants to talk to the database must use this interface.

```csharp
public interface IGenericRepository<T> where T : class
{
    Task<T>              GetByIdAsync(Expression<Func<T, bool>> condition);
    Task<IEnumerable<T>> GetAllAsync();
    Task<T>              AddAsync(T entity);
    Task                 UpdateAsync(T entity);
    Task                 DeleteAsync(int id);
}
```

**When it hits:** Never directly — it's an abstraction. The `GenericRepository<T>` is the real impl.

#### `Repository/GenericRepository.cs` — Generic Repository Implementation

**Purpose:** Provides reusable CRUD operations for **any entity type** using EF Core. This removes the need to write separate repositories per entity.

| Method | What it does |
|--------|-------------|
| `GetAllAsync()` | Fetches all rows of type T (with `AsNoTracking` for performance) |
| `GetByIdAsync(condition)` | Fetches first matching row using a LINQ predicate (e.g., `x => x.Id == 5`) |
| `AddAsync(entity)` | Inserts the entity and saves changes |
| `UpdateAsync(entity)` | Marks entity as modified and saves |
| `DeleteAsync(id)` | Finds by PK, removes, and saves |

**When it hits:** Every time a Service performs a database operation. For example, `ProductService.GetAllAsync()` calls `_repository.GetAllAsync()` which calls this.

---

### 🔧 Services Layer

Services contain the **business logic**. They sit between Controllers and Repository.

#### `Services/AuthService/IAuthService.cs`
Defines the authentication contract:
- `RegisterAsync(RegisterDto)` → `AuthResponseDto`
- `LoginAsync(LoginDto)` → `AuthResponseDto`

#### `Services/AuthService/AuthService.cs` — Authentication Logic

**How Register works:**
1. Checks if the email already exists → throws if it does
2. Maps `RegisterDto` → `User` (via AutoMapper, password field is ignored in mapping)
3. Hashes the password using **BCrypt**: `BCrypt.HashPassword(dto.Password)`
4. Assigns `Roleid = 2` (regular user role)
5. Saves to DB via `_userRepo.AddAsync(user)`
6. Generates a JWT token using `GenerateToken(user)`
7. Returns `AuthResponseDto { Token, Message }`

**How Login works:**
1. Finds user by email
2. Verifies password against stored hash: `BCrypt.Verify(dto.Password, user.Passwordhash)`
3. If valid, generates and returns a JWT token

**How JWT Token Generation works:**
- Creates claims: `id` (user ID) and `ClaimTypes.Role` (role ID)
- Signs with `HMACSHA256` using the secret from `appsettings.json`
- Token expires in **1 hour**

**When it hits:** `POST /api/auth/register` and `POST /api/auth/login`

---

#### `Services/ProductService/IProductService.cs` & `ProductService.cs`

**Purpose:** Business logic for product CRUD.

| Method | What it does |
|--------|-------------|
| `GetAllAsync()` | Gets all products, maps to `IEnumerable<ProductDto>` |
| `GetByIdAsync(id)` | Gets single product by ID, throws if not found |
| `CreateAsync(dto)` | Maps dto → Product entity, saves, returns ProductDto |
| `UpdateAsync(id, dto)` | Loads existing product, maps dto onto it (AutoMapper), saves |
| `DeleteAsync(id)` | Loads product, deletes from DB |

**When it hits:** `GET/POST/PUT/DELETE /api/product`

---

#### `Services/Categories/ICategoryService.cs` & `CategoryService.cs`

**Purpose:** Business logic for category CRUD — same pattern as ProductService.

| Method | What it does |
|--------|-------------|
| `GetAllAsync()` | Returns all categories as `IEnumerable<CategoryDto>` |
| `GetByIdAsync(id)` | Returns one category |
| `CreateAsync(dto)` | Creates a new category |
| `UpdateAsync(id, dto)` | Updates existing category |
| `DeleteAsync(id)` | Deletes category |

**When it hits:** `GET/POST/PUT/DELETE /api/category`

---

#### `Services/CartService/ICartService.cs` & `CartService.cs`

**Purpose:** Manages shopping cart business logic per user.

| Method | What it does |
|--------|-------------|
| `AddToCartAsync(userId, dto)` | Finds or creates cart for user. If product already in cart, increments quantity. Otherwise adds new CartItem. |
| `GetCartAsync(userId)` | Uses EF `Include()` to load cart + items + product details. Returns `CartDto`. |
| `UpdateCartItemAsync(userId, productId, qty)` | Changes item quantity. If qty ≤ 0, removes the item instead. |
| `RemoveFromCartAsync(userId, productId)` | Finds the cart item and deletes it. |

**Key Design:** Cart is lazily created. If a user doesn't have a cart yet when they add a product, one is automatically created for them.

**When it hits:** `POST/GET/PUT/DELETE /api/cart` — all protected by `[Authorize]`

---

#### `Services/WishListService/IWishlistService.cs` & `WishlistService.cs`

**Purpose:** Manages wishlist per user (save-for-later items).

| Method | What it does |
|--------|-------------|
| `AddToWishlistAsync(userId, dto)` | Finds or creates wishlist. If product already in list, silently ignores it (no duplicates). |
| `GetWishlistAsync(userId)` | Loads wishlist + items + product info via `Include()`. Returns `WishlistDto`. |
| `RemoveFromWishlistAsync(userId, productId)` | Finds and deletes the wishlist item. |

**When it hits:** `POST/GET/DELETE /api/wishlist` — all protected by `[Authorize]`

---

### 🌐 Controllers Layer

Controllers are the **HTTP entry points**. They validate requests, call services, and return HTTP responses.

#### `Controllers/AuthController.cs`

Base route: `/api/auth`

| Endpoint | HTTP Method | Auth Required | Description |
|----------|-------------|---------------|-------------|
| `/api/auth/register` | POST | ❌ No | Register a new user. Body: `{ name, email, password, phone }` Returns JWT token. |
| `/api/auth/login` | POST | ❌ No | Login with email/password. Returns JWT token. |
| `/api/auth/me` | GET | ✅ Yes | Returns currently logged-in user's ID and role from JWT claims. |

**How it works:**
- Delegates to `IAuthService`
- Extracts user identity from claims using `User.FindFirst("id")` (populated by JWT middleware)

---

#### `Controllers/ProductController.cs`

Base route: `/api/product`

| Endpoint | HTTP Method | Auth Required | Description |
|----------|-------------|---------------|-------------|
| `/api/product` | GET | ❌ No | Get all products |
| `/api/product/{id}` | GET | ❌ No | Get product by ID. Returns 404 if not found. |
| `/api/product` | POST | ❌ No | Create a new product. Body: `CreateProductDto`. Returns 201 Created. |
| `/api/product/{id}` | PUT | ❌ No | Update product. Body: `UpdateProductDto`. Returns 204 No Content. |
| `/api/product/{id}` | DELETE | ❌ No | Delete product. Returns 204 No Content. |

> ℹ️ Note: ProductController does not have `[Authorize]` — all CRUD is currently open. Consider restricting POST/PUT/DELETE to Admin role.

---

#### `Controllers/CategoryController.cs`

Base route: `/api/category`

| Endpoint | HTTP Method | Auth Required | Description |
|----------|-------------|---------------|-------------|
| `/api/category` | GET | ❌ No | Get all categories |
| `/api/category/{id}` | GET | ❌ No | Get category by ID |
| `/api/category` | POST | ❌ No | Create new category |
| `/api/category/{id}` | PUT | ❌ No | Update category |
| `/api/category/{id}` | DELETE | ❌ No | Delete category |

---

#### `Controllers/CartController.cs`

Base route: `/api/cart` — **All endpoints require JWT token** (`[Authorize]`)

| Endpoint | HTTP Method | Auth Required | Description |
|----------|-------------|---------------|-------------|
| `/api/cart/add` | POST | ✅ Yes | Add product to cart. Body: `{ productId, quantity }` |
| `/api/cart` | GET | ✅ Yes | Get current user's full cart with product details |
| `/api/cart?productId=X&quantity=Y` | PUT | ✅ Yes | Update quantity of an item |
| `/api/cart/{ProductId}` | DELETE | ✅ Yes | Remove a product from cart |

**User ID Extraction:**
```csharp
private int GetUserId() => int.Parse(User.FindFirst("id").Value);
```
The user ID is read from the JWT token claims. No need to pass it in the request — it's automatically extracted.

---

#### `Controllers/WishlistController.cs`

Base route: `/api/wishlist` — **All endpoints require JWT token** (`[Authorize]`)

| Endpoint | HTTP Method | Auth Required | Description |
|----------|-------------|---------------|-------------|
| `/api/wishlist` | POST | ✅ Yes | Add product to wishlist. Body: `{ productId }` |
| `/api/wishlist` | GET | ✅ Yes | Get current user's full wishlist |
| `/api/wishlist/{ProductId}` | DELETE | ✅ Yes | Remove product from wishlist |

---

### 🗺️ `Common/` — AutoMapper Profiles

AutoMapper is used to convert between domain Models and DTOs without manual property-by-property assignment.

#### `Common/MappinProfie.cs`
Registers two-way mappings (`ReverseMap()`) for:
- `Product` ↔ `ProductDto` / `CreateProductDto` / `UpdateProductDto`
- `Category` ↔ `CategoryDto` / `CreateCategoryDto` / `UpdateCategoryDto`
- `CartItem` ↔ `CartItemDto`
- `Cart` ↔ `CartDto`
- `WhishlistItem` ↔ `WhishlistItemDto`
- `Wishlist` ↔ `WishlistDto`

**When it hits:** Every time a Service calls `_mapper.Map<Destination>(source)`. Registered on app start via `builder.Services.AddAutoMapper(typeof(Program))`.

#### `Common/AuthMappingProfile.cs`
Maps `RegisterDto` → `User`:
- All fields mapped automatically **except** `Passwordhash` (which is ignored because BCrypt hashing is done manually in `AuthService`).

---

## 🔄 Request Flow (End-to-End)

### Example: User Adds a Product to Cart

```
1. Client (React app on localhost:3000)
   └─── POST /api/cart/add
        Header: Authorization: Bearer <JWT_TOKEN>
        Body:   { "productId": 5, "quantity": 2 }

2. ASP.NET Core Middleware Pipeline
   └─── CORS checks origin (allows localhost:3000)
   └─── JWT Authentication Middleware
        └─── Reads Authorization header
        └─── Validates token signature using "ThisIsASecretKeyForJwtTokenGeneration"
        └─── Extracts claims → populates User.FindFirst("id") = "3"

3. CartController.AddToCart()
   └─── [Authorize] → checks the user is authenticated ✅
   └─── GetUserId() → reads userId = 3 from token
   └─── Calls _cartService.AddToCartAsync(3, dto)

4. CartService.AddToCartAsync(userId=3, dto)
   └─── Queries DB: "Does a cart exist for userId=3?"
        If NO → creates new Cart { Userid=3 }, saves to DB
        If YES → uses existing cart
   └─── Queries DB: "Is productId=5 already in this cart?"
        If YES → increments Quantity by 2
        If NO  → creates new CartItem { CartId, ProductId=5, Quantity=2 }
   └─── Saves to DB (via GenericRepository.UpdateAsync/AddAsync)

5. GenericRepository
   └─── _context.Set<Cartitem>().AddAsync(cartItem)
   └─── _context.SaveChangesAsync()
        └─── EF Core generates SQL: INSERT INTO cartitems(cartid, productid, quantity) VALUES(1, 5, 2)
        └─── Sends to PostgreSQL

6. Response back to Client
   └─── 200 OK → { "message": "Product added to cart successfully" }
```

---

### Example: User Registers

```
1. POST /api/auth/register
   Body: { "name": "Eswar", "email": "eswar@test.com", "password": "pass123", "phone": "9999999999" }

2. AuthController.Register(dto)
   └─── Calls _authService.RegisterAsync(dto)

3. AuthService.RegisterAsync(dto)
   └─── Checks if email exists in DB → throws "Email already in use" if yes
   └─── Maps RegisterDto → User via AutoMapper (password field ignored)
   └─── Hashes password: BCrypt.HashPassword("pass123") → "$2a$11$..."
   └─── Sets Roleid = 2 (regular user)
   └─── Saves User to DB
   └─── Generates JWT token with claims { id: <userId>, role: "2" }
   └─── Returns AuthResponseDto { Token: "eyJ...", Message: "User registered successfully" }

4. Response → 200 OK
   { "token": "eyJ...", "message": "User registered successfully" }
```

---

## 🚀 How to Run the Project

### Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download)
- [PostgreSQL](https://www.postgresql.org/download/) running on port `5432`
- Database named `ekart` (or update `appsettings.json`)

### Setup Steps

**1. Clone / Open the solution**
```bash
cd "EKartWebsiteSolution"
```

**2. Update connection string in `appsettings.json`**
```json
"DefaultConnection": "Host=localhost;Port=5432;Database=ekart;Username=postgres;Password=YOUR_PASSWORD"
```

**3. Apply database migrations** (if you have migration files)
```bash
cd EKartWebsite
dotnet ef database update
```

**4. Run the application**
```bash
dotnet run
```

**5. Open Swagger UI**
- HTTP:  http://localhost:5043/swagger
- HTTPS: https://localhost:7183/swagger

### Testing with Swagger
1. Call `POST /api/auth/register` to create an account
2. Call `POST /api/auth/login` to get a JWT token
3. Click **Authorize** (🔒) in Swagger UI, paste: `Bearer <your-token>`
4. Now you can call protected endpoints like `/api/cart` and `/api/wishlist`

---

## 🔐 Authentication Flow

```
Register/Login ──→ Returns JWT Token
                          │
                          ▼
              Client stores token (localStorage)
                          │
                          ▼
         Every request: Authorization: Bearer <token>
                          │
                          ▼
         JWT Middleware validates token
                          │
            ┌─────────────┴──────────────┐
            ▼                            ▼
      Token valid                  Token invalid
      → User.Identity              → 401 Unauthorized
        populated
      → Controller runs
```

**JWT Token contains:**
- `id` — User's database ID
- `ClaimTypes.Role` — User's role ID

**Token expires:** 1 hour after issue

---

## 📦 NuGet Packages

| Package | Version | Why it's used |
|---------|---------|----------------|
| `Microsoft.EntityFrameworkCore` | 8.0.0 | ORM for database access |
| `Npgsql.EntityFrameworkCore.PostgreSQL` | 8.0.0 | PostgreSQL provider for EF Core |
| `AutoMapper` | 12.0.1 | Model ↔ DTO object mapping |
| `AutoMapper.Extensions.Microsoft.DependencyInjection` | 12.0.1 | DI integration for AutoMapper |
| `BCrypt.Net-Next` | 4.0 | Secure password hashing |
| `Microsoft.AspNetCore.Authentication.JwtBearer` | 8.0.0 | JWT token authentication middleware |
| `System.IdentityModel.Tokens.Jwt` | 8.0.0 | JWT token creation |
| `Swashbuckle.AspNetCore` | 6.6.2 | Swagger/OpenAPI UI |
| `Microsoft.EntityFrameworkCore.Design` | 8.0.0 | EF Core migration CLI tools |
| `Microsoft.EntityFrameworkCore.Tools` | 8.0.0 | Package Manager Console migration tools |

---

## 🏗️ Architecture Layers

```
┌─────────────────────────────────────┐
│          HTTP Client (React)        │ ← Any browser frontend
└─────────────────┬───────────────────┘
                  │ HTTP Request
┌─────────────────▼───────────────────┐
│     Controllers (API Layer)         │ ← Receive HTTP, validate, delegate
│  AuthController, ProductController  │
│  CartController, WishlistController │
└─────────────────┬───────────────────┘
                  │ calls
┌─────────────────▼───────────────────┐
│     Services (Business Logic)       │ ← Rules, workflows, orchestration
│  AuthService, ProductService        │
│  CartService, WishlistService       │
└─────────────────┬───────────────────┘
                  │ calls
┌─────────────────▼───────────────────┐
│     Repository (Data Access)        │ ← Generic CRUD via EF Core
│     GenericRepository<T>            │
└─────────────────┬───────────────────┘
                  │ queries
┌─────────────────▼───────────────────┐
│     EkartDbContext (EF Core)        │ ← Translates to SQL
└─────────────────┬───────────────────┘
                  │ SQL
┌─────────────────▼───────────────────┐
│         PostgreSQL Database         │ ← ekart database on port 5432
└─────────────────────────────────────┘
```

**Pattern used:** **Repository Pattern** + **Service Layer Pattern** + **DTO Pattern**

---

## ⚠️ Known Issues / Improvement Points

1. **`ProductController` and `CategoryController` have no `[Authorize]`** — Any anonymous user can create, update, or delete products. This should be restricted to Admin users.

2. **Hard-coded connection string in `EkartDbContext.cs`** — The `OnConfiguring` method has the connection string directly embedded as a warning in the code. This is a security risk and redundant since `Program.cs` already passes it via DI.

3. **No Order/Payment controllers** — The `Order`, `Orderitem`, and `Payment` models and DTOs exist in the DB context, but no controllers or services are implemented yet for checkout flow.

4. **JWT key is in `appsettings.json`** — Should be moved to environment variables or `secrets.json` for production.

5. **Migrations folder is empty** — Schema was likely scaffolded from an existing database (`dotnet ef dbcontext scaffold`). If starting fresh, you'd need to run `dotnet ef migrations add InitialCreate`.

6. **Typo in `Wishlist`** — The DB table uses `Whishlist` (note the extra 'h') — this is carried through the entire codebase consistently but worth being aware of.

---

## 🧪 API Endpoints Summary

| Module | Method | Endpoint | Auth | Description |
|--------|--------|----------|------|-------------|
| Auth | POST | `/api/auth/register` | ❌ | Register new user |
| Auth | POST | `/api/auth/login` | ❌ | Login, get JWT |
| Auth | GET | `/api/auth/me` | ✅ | Get logged-in user info |
| Products | GET | `/api/product` | ❌ | Get all products |
| Products | GET | `/api/product/{id}` | ❌ | Get product by ID |
| Products | POST | `/api/product` | ❌ | Create product |
| Products | PUT | `/api/product/{id}` | ❌ | Update product |
| Products | DELETE | `/api/product/{id}` | ❌ | Delete product |
| Categories | GET | `/api/category` | ❌ | Get all categories |
| Categories | GET | `/api/category/{id}` | ❌ | Get category by ID |
| Categories | POST | `/api/category` | ❌ | Create category |
| Categories | PUT | `/api/category/{id}` | ❌ | Update category |
| Categories | DELETE | `/api/category/{id}` | ❌ | Delete category |
| Cart | POST | `/api/cart/add` | ✅ | Add product to cart |
| Cart | GET | `/api/cart` | ✅ | View cart |
| Cart | PUT | `/api/cart` | ✅ | Update cart item qty |
| Cart | DELETE | `/api/cart/{ProductId}` | ✅ | Remove from cart |
| Wishlist | POST | `/api/wishlist` | ✅ | Add to wishlist |
| Wishlist | GET | `/api/wishlist` | ✅ | View wishlist |
| Wishlist | DELETE | `/api/wishlist/{ProductId}` | ✅ | Remove from wishlist |

---

*README generated for EKartWebsiteSolution — ASP.NET Core 8 E-Commerce API*
