// Shared domain types — mirror the live Supabase schema for the Antigravity store.
// Keep these in sync with the migration in /supabase.

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  author: string;
  genre: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category_id: string | null;
  theme_tags: string[];
  images: string[];
  features: string[];
  created_at?: string;
  updated_at?: string | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  price_at_purchase: number;
}

export interface Order {
  id: string;
  customer_name: string;
  customer_email: string | null;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  subtotal: number;
  discount_amount: number;
  tax: number;
  shipping: number;
  total_amount: number;
  shipping_address_line1: string | null;
  shipping_city: string | null;
  shipping_state: string | null;
  shipping_postal_code: string | null;
  shipping_country: string | null;
  created_at?: string;
  updated_at?: string | null;
  order_items?: OrderItem[];
}

export type OrderStatus = Order['status'];

// Payload shape when inserting/updating a product. Arrays must be sent as
// native arrays (supabase-js serializes arrays/text[] and JSONB correctly);
// features is a JSONB column and must be a JSON array of strings.
export type ProductInput = {
  name: string;
  author: string;
  genre: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category_id: string;
  theme_tags: string[];
  images: string[];
  features: string[];
};
