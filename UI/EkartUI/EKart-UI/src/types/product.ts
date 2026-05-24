export type Product = {
  id:           number;
  name:         string;
  description:  string;
  price:        number;
  imageUrl:     string;
  categoryId:   number;
  categoryName?: string;  // populated by Include(p => p.Category)
  stock?:        number;  // current inventory count
}

export interface RawWishlistItemDto {
  productId: number;
  productName: string;
  price: number;
  imageUrl: string;
}

export interface PaginatedResult<T> {
  items: T[];
  totalItems: number;
  pageNumber: number;
  pageSize: number;
}
