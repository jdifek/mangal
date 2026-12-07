/*
# Create product reviews and orders tables (single-tenant, no auth)

1. New Tables
- `reviews` — customer reviews left on product pages
  - `id` (uuid, primary key)
  - `product_slug` (text, not null) — matches product slug in the site content
  - `name` (text, not null) — reviewer name
  - `rating` (integer, not null) — 1..5
  - `text` (text, not null) — review body
  - `created_at` (timestamptz, default now())
- `orders` — checkout submissions (cash on delivery / Nova Poshta)
  - `id` (uuid, primary key)
  - `order_number` (text) — human readable reference
  - `full_name` (text, not null)
  - `phone` (text, not null)
  - `city` (text, not null) — free input, no select
  - `warehouse` (text, not null) — Nova Poshta branch number
  - `comment` (text) — optional
  - `items` (jsonb, not null) — ordered items snapshot (title, qty, price, engraving)
  - `total` (integer, not null) — order total in UAH
  - `created_at` (timestamptz, default now())
2. Security
- RLS enabled on both tables.
- Public catalog: anyone can read reviews; nobody can read orders anonymously (privacy).
- Anyone can submit a review or an order (public storefront, no sign-in).
- Only the storefront writes; no public update/delete.
3. Notes
- Single-tenant, no-auth app, so policies target anon + authenticated.
- Order details are intentionally NOT publicly readable; only INSERT is allowed.
*/

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_slug text NOT NULL,
  name text NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  warehouse text NOT NULL,
  comment text,
  items jsonb NOT NULL,
  total integer NOT NULL,
  engraving text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON reviews TO anon, authenticated;
GRANT INSERT ON reviews TO anon, authenticated;
GRANT INSERT ON orders TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read reviews" ON reviews;
CREATE POLICY "Public can read reviews"
ON reviews FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public can submit reviews" ON reviews;
CREATE POLICY "Public can submit reviews"
ON reviews FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Public can submit orders" ON orders;
CREATE POLICY "Public can submit orders"
ON orders FOR INSERT
TO anon, authenticated
WITH CHECK (true);
