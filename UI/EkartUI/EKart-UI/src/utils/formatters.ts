// src/utils/formatters.ts
// Utility functions for formatting display values

/**
 * Format a number as Indian Rupee currency
 * @example formatCurrency(1999) → "₹1,999.00"
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);
};

/**
 * Format a date string to a readable format
 * @example formatDate("2026-05-11T10:00:00") → "11 May 2026"
 */
export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

/**
 * Truncate text to a maximum length with ellipsis
 * @example truncateText("Long product description...", 50) → "Long product descr..."
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
};

/**
 * Capitalize first letter of each word
 * @example capitalize("hello world") → "Hello World"
 */
export const capitalize = (text: string): string => {
  return text.replace(/\b\w/g, (char) => char.toUpperCase());
};
