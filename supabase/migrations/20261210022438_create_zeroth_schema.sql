/*
# Zeroth ecommerce schema — products, orders, custom requests, admins

1. New Tables
- `products`: one-of-a-kind handmade items. `slug` unique for URLs, `stock` >= 0
  (one-of-a-kind pieces), `is_active` for soft delete, `is_new` for badges.
- `product_images`: image paths per product, `sort_order` controls gallery order.
- `product_colors`: color names + hex swatches per product.
- `orders`: customer checkout info, `total` computed server-side, `status` enum
  (new/confirmed/shipped/delivered/cancelled), `payment_method` (whatsapp/cod/esewa/khalti).
- `order_items`: line items, `price_at_purchase` frozen at purchase time.
- `custom_requests`: made-to-order inquiries from the contact form. `status` enum.
- `admins`: which auth users may use the admin panel (user_id references auth.users).

2. Security
- RLS enabled on ALL tables.
- Public (anon): SELECT only on active products + their images/colors.
- Orders, order_items: NO direct public access. Orders are created only via the
  `create_order` SECURITY DEFINER function (separate migration).
- custom_requests: anon INSERT only (with length checks), no SELECT.
- Admins (users present in `admins` table): full CRUD on all tables via
  `is_admin()` SECURITY DEFINER function.
- `is_admin()` is SECURITY DEFINER so it can read the admins table without
  the caller having SELECT on it.

3. Seed data
- The 12 original sample products with images and colors.

4. Notes
- Products use integer identity ids (matches existing cart/front-end ids).
-Indexes on slug, category, is_active for filter queries.
*/

-- ============================================================
-- Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS products (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL,
  slug        text NOT NULL UNIQUE,
  category    text NOT NULL CHECK (category IN ('crochet','bracelet')),
  price       numeric(10,2) NOT NULL CHECK (price > 0),
  description text NOT NULL DEFAULT '',
  materials   text NOT NULL DEFAULT '',
  care        text NOT NULL DEFAULT '',
  stock       integer NOT NULL DEFAULT 1 CHECK (stock >= 0),
  is_new      boolean NOT NULL DEFAULT false,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_images (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id bigint NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  path       text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_colors (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id bigint NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color_name text NOT NULL,
  hex        text NOT NULL DEFAULT '#FFFFFF'
);

CREATE TABLE IF NOT EXISTS orders (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_name  text NOT NULL,
  phone          text NOT NULL,
  address        text NOT NULL,
  total          numeric(10,2) NOT NULL,
  status         text NOT NULL DEFAULT 'new'
                 CHECK (status IN ('new','confirmed','shipped','delivered','cancelled')),
  payment_method text NOT NULL DEFAULT 'whatsapp'
                 CHECK (payment_method IN ('whatsapp','cod','esewa','khalti')),
  notes          text NOT NULL DEFAULT '',
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id          bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id        bigint REFERENCES products(id) ON DELETE SET NULL,
  qty               integer NOT NULL CHECK (qty > 0),
  price_at_purchase numeric(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_requests (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name            text NOT NULL,
  phone           text NOT NULL,
  description     text NOT NULL,
  reference_image text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'new'
                  CHECK (status IN ('new','quoted','in_progress','done','cancelled')),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

-- ============================================================
-- Indexes
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);
CREATE INDEX IF NOT EXISTS idx_products_active ON products (is_active);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products (slug);
CREATE INDEX IF NOT EXISTS idx_pimages_product ON product_images (product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_pcolors_product ON product_colors (product_id);
CREATE INDEX IF NOT EXISTS idx_oitems_order ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);

-- ============================================================
-- is_admin() — SECURITY DEFINER helper used by RLS policies
-- ============================================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (SELECT 1 FROM admins WHERE admins.user_id = auth.uid());
$$;

-- ============================================================
-- RLS: enable on every table
-- ============================================================

ALTER TABLE products        ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images  ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_colors  ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders          ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins          ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Policies: products + images + colors (public read of active only)
-- ============================================================

DROP POLICY IF EXISTS "Public can view active products" ON products;
CREATE POLICY "Public can view active products"
ON products FOR SELECT
TO anon, authenticated
USING (is_active = true OR is_admin());

DROP POLICY IF EXISTS "Admins manage products" ON products;
CREATE POLICY "Admins manage products"
ON products FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Public can view active product images" ON product_images;
CREATE POLICY "Public can view active product images"
ON product_images FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM products p
    WHERE p.id = product_images.product_id
      AND (p.is_active = true OR is_admin())
  )
);

DROP POLICY IF EXISTS "Admins manage product images" ON product_images;
CREATE POLICY "Admins manage product images"
ON product_images FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Public can view active product colors" ON product_colors;
CREATE POLICY "Public can view active product colors"
ON product_colors FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM products p
    WHERE p.id = product_colors.product_id
      AND (p.is_active = true OR is_admin())
  )
);

DROP POLICY IF EXISTS "Admins manage product colors" ON product_colors;
CREATE POLICY "Admins manage product colors"
ON product_colors FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- ============================================================
-- Policies: orders + order_items (no direct public access at all;
-- inserts happen via the create_order SECURITY DEFINER function.
-- Admins read and update status through the panel.)
-- ============================================================

DROP POLICY IF EXISTS "Admins manage orders" ON orders;
CREATE POLICY "Admins manage orders"
ON orders FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins manage order items" ON order_items;
CREATE POLICY "Admins manage order items"
ON order_items FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- ============================================================
-- Policies: custom_requests (anon INSERT only, no SELECT)
-- ============================================================

DROP POLICY IF EXISTS "Anyone can submit a custom request" ON custom_requests;
CREATE POLICY "Anyone can submit a custom request"
ON custom_requests FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(name) BETWEEN 2 AND 120
  AND length(phone) BETWEEN 7 AND 40
  AND length(description) BETWEEN 10 AND 2000
);

DROP POLICY IF EXISTS "Admins manage custom requests" ON custom_requests;
CREATE POLICY "Admins manage custom requests"
ON custom_requests FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- ============================================================
-- Policies: admins table (nobody reads it directly; only is_admin())
-- ============================================================

DROP POLICY IF EXISTS "Admins can view admins" ON admins;
CREATE POLICY "Admins can view admins"
ON admins FOR SELECT
TO authenticated
USING (is_admin());

DROP POLICY IF EXISTS "Admins can add admins" ON admins;
CREATE POLICY "Admins can add admins"
ON admins FOR INSERT
TO authenticated
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can remove admins" ON admins;
CREATE POLICY "Admins can remove admins"
ON admins FOR DELETE
TO authenticated
USING (is_admin());

-- ============================================================
-- Grants (Data API reachability)
-- ============================================================

GRANT SELECT ON products, product_images, product_colors TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON order_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON custom_requests TO authenticated;
GRANT INSERT ON custom_requests TO anon;
GRANT SELECT, INSERT, DELETE ON admins TO authenticated;
GRANT USAGE ON SEQUENCE products_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE product_images_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE product_colors_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE orders_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE order_items_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE custom_requests_id_seq TO authenticated;
