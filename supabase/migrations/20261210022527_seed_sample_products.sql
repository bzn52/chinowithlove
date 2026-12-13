/*
# Seed 12 sample products with images and colors

1. Data
- Inserts the 12 original Zeroth sample products (crochet + bracelets) with
  their images (placeholder URLs) and color rows.

2. Notes
- Idempotent: products are looked up by slug before inserting, so re-running
  this migration does not create duplicates.
*/

INSERT INTO products (name, slug, category, price, description, materials, care, stock, is_new, is_active)
VALUES
  ('Sunny Bee Keychain', 'sunny-bee-keychain', 'crochet', 8.00, 'A tiny striped bee with floppy wings, ready to buzz along on your keys or bag. Stitched with a lot of patience and a little bit of honey.', 'Cotton yarn, Polyfill, Steel keyring', 'Spot-clean gently, keep away from curious cats and washing machines', 1, true, true),
  ('Strawberry Milk Keychain', 'strawberry-milk-keychain', 'crochet', 8.00, 'A plump little strawberry with a green leafy top. Sweet, pocket-sized, and impossible not to smile at.', 'Cotton yarn, Polyfill, Steel keyring', 'Spot-clean gently, keep away from curious cats and washing machines', 3, true, true),
  ('Daisy Bloom Flower', 'daisy-bloom-flower', 'crochet', 12.00, 'A forever daisy with a bendable stem — pops it in a mini vase, wrap it as a gift, or tuck it into a plant that never blooms.', 'Cotton yarn, Floral wire, Polyfill', 'Dust lightly, reshape the wired stem by hand', 5, false, true),
  ('Lavender Sprig Flower', 'lavender-sprig-flower', 'crochet', 11.00, 'A soft bundle of lavender stitches on a wired stem. Calm on a desk, lovely in a bouquet, never needs watering.', 'Cotton yarn, Floral wire', 'Dust lightly, reshape the wired stem by hand', 4, false, true),
  ('Mochi the Bunny Plushie', 'mochi-the-bunny-plushie', 'crochet', 28.00, 'A squishy bunny with big ears and a little heart. Sits perfectly on a shelf, snuggles perfectly in a tote.', 'Cotton yarn, Polyfill, Safety eyes', 'Spot-clean gently, keep away from curious cats and washing machines', 1, true, true),
  ('Cloud Cat Plushie', 'cloud-cat-plushie', 'crochet', 30.00, 'A round, sleepy cat in cloud grey. Soft enough to squish, cute enough to hoard. Made to sit, made to be loved.', 'Cotton yarn, Polyfill, Embroidered face', 'Spot-clean gently, keep away from curious cats and washing machines', 2, false, true),
  ('Market Day Mini Bag', 'market-day-mini-bag', 'crochet', 34.00, 'A buttery-yellow mini bag with a scalloped flap and wooden button. Fits your phone, lip balm and one emergency snack.', 'Cotton yarn, Wooden button, Lining fabric', 'Hand-wash cool, air-dry flat, reshape while damp', 1, true, true),
  ('Sage Crossbody Bag', 'sage-crossbody-bag', 'crochet', 42.00, 'A leafy sage crossbody with a long strap and roomy inside. Wears well with jeans, linen, and everything in between.', 'Cotton yarn, Lining fabric, Magnetic clasp', 'Hand-wash cool, air-dry flat, reshape while damp', 2, false, true),
  ('Pastel Sky Bracelet', 'pastel-sky-bracelet', 'bracelet', 9.00, 'Glass beads in a soft sky of pink, lilac and pearl. Stretches gently to fit most wrists — no clasp fuss.', 'Glass beads, Elastic cord', 'Remove before swimming, keep away from perfume and sprays', 6, false, true),
  ('Ocean Glass Bracelet', 'ocean-glass-bracelet', 'bracelet', 10.00, 'Sea-glass blues and a single starfish charm. Like wearing a tiny piece of the shoreline.', 'Sea glass beads, Charm, Elastic cord', 'Remove before swimming, keep away from perfume and sprays', 4, true, true),
  ('Buttercup Bracelet', 'buttercup-bracelet', 'bracelet', 9.00, 'Butter-yellow beads with tiny gold accents, warm as a late-afternoon nap in the sun.', 'Glass beads, Gold spacer beads, Elastic cord', 'Remove before swimming, keep away from perfume and sprays', 5, false, true),
  ('Mint Chip Bracelet', 'mint-chip-bracelet', 'bracelet', 10.00, 'Mint green and cocoa brown beads, crisp as the ice cream it''s named after. A little snack for your wrist.', 'Glass beads, Elastic cord', 'Remove before swimming, keep away from perfume and sprays', 3, false, true)
ON CONFLICT (slug) DO NOTHING;

-- Images (one placeholder per product; slugs keep this idempotent)
INSERT INTO product_images (product_id, path, sort_order)
SELECT p.id, v.path, 0
FROM products p
JOIN (VALUES
  ('sunny-bee-keychain',        'https://placehold.co/800x800/FFF3D6/F2B705.webp?text=Sunny+Bee+Keychain'),
  ('strawberry-milk-keychain',  'https://placehold.co/800x800/FDE2E4/D6336C.webp?text=Strawberry+Keychain'),
  ('daisy-bloom-flower',        'https://placehold.co/800x800/F3F9F1/74A57F.webp?text=Daisy+Bloom'),
  ('lavender-sprig-flower',     'https://placehold.co/800x800/EDE3F7/8E7CC3.webp?text=Lavender+Sprig'),
  ('mochi-the-bunny-plushie',   'https://placehold.co/800x800/FDE8EE/E8998D.webp?text=Mochi+the+Bunny'),
  ('cloud-cat-plushie',         'https://placehold.co/800x800/F0F4F8/8DA9C4.webp?text=Cloud+Cat+Plushie'),
  ('market-day-mini-bag',       'https://placehold.co/800x800/FFF8E7/D4A94E.webp?text=Market+Day+Mini+Bag'),
  ('sage-crossbody-bag',        'https://placehold.co/800x800/EEF5EF/6B9080.webp?text=Sage+Crossbody+Bag'),
  ('pastel-sky-bracelet',       'https://placehold.co/800x800/FDF0F5/C48B9F.webp?text=Pastel+Sky+Bracelet'),
  ('ocean-glass-bracelet',      'https://placehold.co/800x800/E8F4F8/4A90A4.webp?text=Ocean+Glass+Bracelet'),
  ('buttercup-bracelet',        'https://placehold.co/800x800/FFF6DC/E0A526.webp?text=Buttercup+Bracelet'),
  ('mint-chip-bracelet',        'https://placehold.co/800x800/EDF7F0/5FA777.webp?text=Mint+Chip+Bracelet')
) AS v(slug, path) ON v.slug = p.slug
WHERE NOT EXISTS (
  SELECT 1 FROM product_images pi WHERE pi.product_id = p.id
);

-- Colors (slugs keep this idempotent)
INSERT INTO product_colors (product_id, color_name, hex)
SELECT p.id, v.color_name, v.hex
FROM products p
JOIN (VALUES
  ('sunny-bee-keychain',        'yellow',   '#F2CC5A'),
  ('strawberry-milk-keychain',  'pink',     '#F2A7BB'),
  ('strawberry-milk-keychain',  'green',    '#8FBF8F'),
  ('daisy-bloom-flower',        'white',    '#FAFAFA'),
  ('daisy-bloom-flower',        'yellow',   '#F2CC5A'),
  ('daisy-bloom-flower',        'green',    '#8FBF8F'),
  ('lavender-sprig-flower',     'lavender', '#C4B2E0'),
  ('lavender-sprig-flower',     'green',    '#8FBF8F'),
  ('mochi-the-bunny-plushie',   'pink',     '#F2A7BB'),
  ('mochi-the-bunny-plushie',   'cream',    '#F5EAD8'),
  ('cloud-cat-plushie',         'blue',     '#93BFD6'),
  ('cloud-cat-plushie',         'white',    '#FAFAFA'),
  ('market-day-mini-bag',       'yellow',   '#F2CC5A'),
  ('market-day-mini-bag',       'cream',    '#F5EAD8'),
  ('sage-crossbody-bag',        'green',    '#8FBF8F'),
  ('sage-crossbody-bag',        'sage',     '#B7CDB4'),
  ('pastel-sky-bracelet',       'pink',     '#F2A7BB'),
  ('pastel-sky-bracelet',       'lavender', '#C4B2E0'),
  ('pastel-sky-bracelet',       'white',    '#FAFAFA'),
  ('ocean-glass-bracelet',      'blue',     '#93BFD6'),
  ('ocean-glass-bracelet',      'green',    '#8FBF8F'),
  ('buttercup-bracelet',        'yellow',   '#F2CC5A'),
  ('buttercup-bracelet',        'gold',     '#D9A94E'),
  ('mint-chip-bracelet',        'green',    '#8FBF8F'),
  ('mint-chip-bracelet',        'brown',    '#A07850')
) AS v(slug, color_name, hex) ON v.slug = p.slug
WHERE NOT EXISTS (
  SELECT 1 FROM product_colors pc
  WHERE pc.product_id = p.id AND pc.color_name = v.color_name
);
