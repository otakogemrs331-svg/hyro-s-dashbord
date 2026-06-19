/*
# Create core store tables (products, categories, orders, order_items)

1. Overview
   This migration provisions the live Supabase instance with the store data
   layer that the production "Hyro" storefront already expects. It mirrors the
   schema defined in the GitHub repository (supabase/schema.sql) so that the
   Admin Dashboard and the storefront share one source of truth.

2. New Tables
   - `categories`
       - id          uuid primary key
       - name        varchar(100), unique, not null
       - slug        varchar(100), unique, not null
       - description text
       - created_at  timestamptz default now()
   - `products`
       - id           uuid primary key
       - name         varchar(255), not null
       - author       varchar(255), not null
       - genre        varchar(100), not null
       - slug         varchar(255), unique, not null
       - description  text, not null
       - price        numeric(10,2), not null, check >= 0
       - stock        integer, not null, default 0, check >= 0
       - category_id  uuid references categories(id) ON DELETE SET NULL
       - theme_tags   text[], default '{}'::text[], not null
       - images       text[], default '{}'::text[], not null
       - features     jsonb, default '[]'::jsonb, not null
            (Updated type to carry premium features list, e.g.
             ["Premium paper","Gold foil layout"], submitted as a JSONB array.)
       - created_at   timestamptz default now()
       - updated_at   timestamptz
   - `orders`
       - id            uuid primary key
       - customer_name varchar(255), not null (admin-created order contact)
       - customer_email varchar(255)
       - status        varchar(50), default 'pending', check in (pending, paid, shipped, cancelled)
       - subtotal      numeric(10,2), not null
       - discount_amount numeric(10,2), default 0, not null
       - tax           numeric(10,2), not null, default 0
       - shipping      numeric(10,2), not null, default 0
       - total_amount  numeric(10,2), not null
       - shipping_address_line1 varchar(255)
       - shipping_city     varchar(100)
       - shipping_state    varchar(100)
       - shipping_postal_code varchar(20)
       - shipping_country  varchar(100)
       - created_at    timestamptz default now()
       - updated_at    timestamptz
   - `order_items`
       - id           uuid primary key
       - order_id     uuid references orders(id) ON DELETE CASCADE, not null
       - product_id   uuid references products(id) ON DELETE SET NULL (preserves order history even if product removed)
       - product_name varchar(255), not null (snapshot at purchase)
       - quantity      integer, not null, check > 0
       - price_at_purchase numeric(10,2), not null, check >= 0
       - created_at   timestamptz default now()

3. Indexes
   - categories.slug
   - products.slug, products.category_id, products.genre
   - orders.status
   - order_items.order_id, order_items.product_id

4. Security (RLS)
   - RLS enabled on every table.
   - Single-tenant admin dashboard (no user auth requested): anon + authenticated
     have full CRUD on all four tables so the client-side dashboard operating
     with the anon key can read/write the store data. Data is intentionally
     shared store-management data, not per-user data.

5. Important Notes
   - `features` is a JSONB array column on products to match the updated
     Supabase type referenced in the task brief. It is distinct from the
     text[] `theme_tags` field. The Dashboard form must submit features as a
     valid JSONB array to avoid 400 payload mismatch errors.
   - `order_items.product_id` uses ON DELETE SET NULL and stores
     `product_name` so deleting a product never breaks historical orders
     (no FK violation, no schema conflict).
   - All migrations are idempotent (IF NOT EXISTS) and policies drop-first.
*/

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------
-- categories
-- ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(100) NOT NULL UNIQUE,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

-- ----------------------------------------------------
-- products
-- ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name         VARCHAR(255) NOT NULL,
    author       VARCHAR(255) NOT NULL,
    genre        VARCHAR(100) NOT NULL,
    slug         VARCHAR(255) NOT NULL UNIQUE,
    description  TEXT NOT NULL,
    price        NUMERIC(10, 2) NOT NULL CONSTRAINT positive_price CHECK (price >= 0),
    stock        INTEGER NOT NULL DEFAULT 0 CONSTRAINT positive_stock CHECK (stock >= 0),
    category_id  UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    theme_tags   TEXT[] DEFAULT '{}'::TEXT[] NOT NULL,
    images       TEXT[] DEFAULT '{}'::TEXT[] NOT NULL,
    features     JSONB DEFAULT '[]'::JSONB NOT NULL,
    created_at   TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at   TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_genre ON public.products(genre);

-- ----------------------------------------------------
-- orders
-- ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255),
    status        VARCHAR(50) DEFAULT 'pending'::VARCHAR NOT NULL
                  CONSTRAINT valid_order_status
                  CHECK (status IN ('pending', 'paid', 'shipped', 'cancelled')),
    subtotal         NUMERIC(10, 2) NOT NULL DEFAULT 0,
    discount_amount  NUMERIC(10, 2) NOT NULL DEFAULT 0,
    tax              NUMERIC(10, 2) NOT NULL DEFAULT 0,
    shipping         NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_amount     NUMERIC(10, 2) NOT NULL DEFAULT 0,
    shipping_address_line1 VARCHAR(255),
    shipping_city        VARCHAR(100),
    shipping_state       VARCHAR(100),
    shipping_postal_code VARCHAR(20),
    shipping_country     VARCHAR(100),
    created_at     TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);

-- ----------------------------------------------------
-- order_items
-- ----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id          UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
    product_id        UUID REFERENCES public.products(id) ON DELETE SET NULL,
    product_name      VARCHAR(255) NOT NULL,
    quantity          INTEGER NOT NULL CONSTRAINT positive_quantity CHECK (quantity > 0),
    price_at_purchase NUMERIC(10, 2) NOT NULL CONSTRAINT positive_item_price CHECK (price_at_purchase >= 0),
    created_at        TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON public.order_items(product_id);

-- ----------------------------------------------------
-- Enable RLS
-- ----------------------------------------------------
ALTER TABLE public.categories   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items  ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------
-- Policies (single-tenant admin dashboard, anon + authenticated full CRUD)
-- categories
-- ----------------------------------------------------
DROP POLICY IF EXISTS "anon_select_categories" ON public.categories;
CREATE POLICY "anon_select_categories" ON public.categories
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_categories" ON public.categories;
CREATE POLICY "anon_insert_categories" ON public.categories
  FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_categories" ON public.categories;
CREATE POLICY "anon_update_categories" ON public.categories
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_categories" ON public.categories;
CREATE POLICY "anon_delete_categories" ON public.categories
  FOR DELETE TO anon, authenticated USING (true);

-- products
DROP POLICY IF EXISTS "anon_select_products" ON public.products;
CREATE POLICY "anon_select_products" ON public.products
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_products" ON public.products;
CREATE POLICY "anon_insert_products" ON public.products
  FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_products" ON public.products;
CREATE POLICY "anon_update_products" ON public.products
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_products" ON public.products;
CREATE POLICY "anon_delete_products" ON public.products
  FOR DELETE TO anon, authenticated USING (true);

-- orders
DROP POLICY IF EXISTS "anon_select_orders" ON public.orders;
CREATE POLICY "anon_select_orders" ON public.orders
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_orders" ON public.orders;
CREATE POLICY "anon_insert_orders" ON public.orders
  FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_orders" ON public.orders;
CREATE POLICY "anon_update_orders" ON public.orders
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_orders" ON public.orders;
CREATE POLICY "anon_delete_orders" ON public.orders
  FOR DELETE TO anon, authenticated USING (true);

-- order_items
DROP POLICY IF EXISTS "anon_select_order_items" ON public.order_items;
CREATE POLICY "anon_select_order_items" ON public.order_items
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_order_items" ON public.order_items;
CREATE POLICY "anon_insert_order_items" ON public.order_items
  FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_order_items" ON public.order_items;
CREATE POLICY "anon_update_order_items" ON public.order_items
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_order_items" ON public.order_items;
CREATE POLICY "anon_delete_order_items" ON public.order_items
  FOR DELETE TO anon, authenticated USING (true);

-- ----------------------------------------------------
-- Seed categories matching the storefront mock data
-- ----------------------------------------------------
INSERT INTO public.categories (name, slug, description)
VALUES
  ('Memoirs', 'memoirs', 'Reflective memoirs and solitude journals.'),
  ('Guidebooks', 'guidebooks', 'Cartographical and botanical alpine guides.'),
  ('Manuals', 'manuals', 'Field manuals for survival and woodcraft.'),
  ('Essays', 'essays', 'Philosophical essays from the wild.'),
  ('Adventure Logs', 'adventure-logs', 'Chronological adventure narratives.')
ON CONFLICT (slug) DO NOTHING;
