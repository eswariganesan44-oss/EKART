import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { Product } from '../types/product';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { resolveImageUrl } from '../utils/imageUrl';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const navigate  = useNavigate();
  const { addToCart, cartItems } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { isAdmin } = useAuth();

  const inCart     = cartItems.some(item => item.productId === product.id);
  const inWishlist = isInWishlist(product.id);

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    inWishlist ? removeFromWishlist(product.id) : addToWishlist(product);
  };

  const handleCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    inCart ? navigate('/cart') : addToCart(product.id);
  };

  return (
    <div
      className="bg-white border border-slate-200 rounded-lg overflow-hidden cursor-pointer flex flex-col
                 shadow-sm hover:-translate-y-1 hover:shadow-lg transition-all duration-200"
      onClick={() => navigate(`/products/${product.id}`)}
      role="article"
      aria-label={product.name}
    >
      {/* Image */}
      <div className="relative bg-slate-50 aspect-square flex items-center justify-center overflow-hidden">
        <img
          src={resolveImageUrl(product.imageUrl)}
          alt={product.name}
          className="w-full h-full object-contain transition-transform duration-300 hover:scale-105"
          loading="lazy"
          onError={(e) => { e.currentTarget.src = '/placeholder.png'; }}
        />
        {/* Wishlist button */}
        {!isAdmin && (
          <button
            className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center
                       bg-white/90 backdrop-blur-sm rounded-full shadow-md text-base
                       hover:scale-110 transition-transform duration-200 z-10"
            onClick={handleWishlist}
            aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
            title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            {inWishlist ? '❤️' : '🤍'}
          </button>
        )}
      </div>

      {/* Info */}
      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <h3
          className="text-sm font-semibold text-slate-800 leading-snug line-clamp-2"
          title={product.name}
        >
          {product.name}
        </h3>

        <p className="text-lg font-bold text-blue-600 tracking-tight">
          ₹{product.price.toLocaleString('en-IN')}
        </p>

        {!isAdmin && (
          <button
            className={`mt-auto w-full py-2 text-sm font-semibold rounded-md transition-colors duration-150
              ${inCart
                ? 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            onClick={handleCart}
            aria-label={inCart ? `Go to cart for ${product.name}` : `Add ${product.name} to cart`}
          >
            {inCart ? '✓ Go to Cart' : 'Add to Cart'}
          </button>
        )}
      </div>
    </div>
  );
}
