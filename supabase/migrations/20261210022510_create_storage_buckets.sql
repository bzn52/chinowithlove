/*
# Storage buckets: product-images (public) + custom-request-refs (private)

1. New Buckets
- `product-images` (public): product photos. Public read; only admins can
  insert/update/delete, enforced with the is_admin() SECURITY DEFINER function.
- `custom-request-refs` (private): reference photos attached to custom order
  requests. Anon can upload (size/type limited client-side); only admins can
  read (via signed URLs from the panel).

2. Security
- Storage policies for both buckets using is_admin() for admin checks.
- Public read allowed only on product-images.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880,
   ARRAY['image/webp','image/png','image/jpeg'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('custom-request-refs', 'custom-request-refs', false, 5242880,
   ARRAY['image/webp','image/png','image/jpeg'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ============================================================
-- product-images policies
-- ============================================================

DROP POLICY IF EXISTS "Public can read product images" ON storage.objects;
CREATE POLICY "Public can read product images"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
CREATE POLICY "Admins can upload product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images' AND is_admin());

DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
CREATE POLICY "Admins can update product images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images' AND is_admin())
WITH CHECK (bucket_id = 'product-images' AND is_admin());

DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;
CREATE POLICY "Admins can delete product images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'product-images' AND is_admin());

-- ============================================================
-- custom-request-refs policies
-- ============================================================

DROP POLICY IF EXISTS "Anyone can upload a custom request reference" ON storage.objects;
CREATE POLICY "Anyone can upload a custom request reference"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'custom-request-refs');

DROP POLICY IF EXISTS "Admins can read custom request references" ON storage.objects;
CREATE POLICY "Admins can read custom request references"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'custom-request-refs' AND is_admin());

DROP POLICY IF EXISTS "Admins can manage custom request references" ON storage.objects;
CREATE POLICY "Admins can manage custom request references"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'custom-request-refs' AND is_admin());
