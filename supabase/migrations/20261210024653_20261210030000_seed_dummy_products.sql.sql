/*
# Seed 12 dummy products with pastel SVG placeholder images

1. Purpose
   Replaces the old seed rows with a fresh dummy catalog. Safe to re-run:
   deletes previous seed data first, then re-inserts.

2. Data
   - `products`: 12 dummy products (6 crochet, 6 bracelet). Prices NPR 250–3500.
     Stock values 0/1/2/5 so "Sold out" and "Only 1 left" states appear.
     4 products flagged `is_new = true`, 1 flagged `is_active = false` to test hiding.
   - `product_colors`: 2–4 colors per product with hex values.
   - `product_images`: 2–3 placeholder SVG paths per product
     (/placeholders/<slug>-1.svg etc.), served from the app's public folder.

3. Security
   - No changes to RLS, policies, or grants.

4. Notes
   - Deletion order respects FKs: product_colors, product_images, then products.
   - Product ids are identity-generated; child rows reference products by slug.
   - Images are app-served SVGs, NOT storage bucket uploads. Swapping to real
     photos later only requires updating the path values (or bucket uploads).
*/

DELETE FROM product_colors;
DELETE FROM product_images;
DELETE FROM products;

INSERT INTO products (slug, name, category, price, description, materials, care, stock, is_new, is_active) VALUES
  ('peach-keychain', 'Peachy Keychain', 'crochet', 350,
   'A plump little peach to brighten your keys. Handmade with soft cotton yarn and lots of love.',
   'Cotton yarn, polyester filling, metal keyring',
   'Spot clean with a damp cloth. Keep away from pets who love to chew.',
   5, true, true),
  ('sunset-bouquet', 'Sunset Flower Bouquet', 'crochet', 1800,
   'A forever bouquet of six crochet blooms in warm sunset shades. Never wilts, never needs watering.',
   'Cotton yarn, floral wire, raffia ribbon',
   'Dust gently with a soft brush. Reshape petals by hand if needed.',
   2, true, true),
  ('bunny-plushie', 'Bramble the Bunny', 'crochet', 1400,
   'A squishy handmade bunny who loves hugs. Weighted just right for cozy naps.',
   'Chenille yarn, polyester filling, embroidered details',
   'Spot clean only. Lots of gentle hugs recommended.',
   1, false, true),
  ('lavender-tote', 'Lavender Market Tote', 'crochet', 3500,
   'A sturdy market tote in soft lavender with sturdy handles. Holds groceries, yarn stashes, everything.',
   'T-shirt yarn, reinforced stitching',
   'Hand wash cold, dry flat. Do not wring.',
   2, false, true),
  ('pastel-coasters', 'Pastel Coaster Set', 'crochet', 800,
   'Set of four round coasters in matching pastels. Protects tables and looks adorable doing it.',
   'Cotton yarn',
   'Machine washable in a laundry bag. Reshape while damp.',
   5, false, true),
  ('butter-scrunchie', 'Buttercream Scrunchie', 'crochet', 250,
   'A ruffly scrunchie in buttery cream. Kind to hair and very cute on wrists.',
   'Cotton yarn, elastic band',
   'Hand wash and air dry.',
   1, true, true),
  ('pastel-stretch', 'Pastel Stretch Bracelet', 'bracelet', 500,
   'Soft glass beads in a gentle pastel mix. Slips on easily and layers beautifully.',
   'Glass beads, elastic cord',
   'Roll on rather than stretch over the hand. Keep dry.',
   5, false, true),
  ('evening-star', 'Evening Star Bracelet', 'bracelet', 1200,
   'Deep blue and silver beads with a tiny star charm. Made for twilit evenings.',
   'Czech glass beads, silver charm, elastic cord',
   'Remove before swimming. Polish charm with a soft cloth.',
   2, true, true),
  ('name-bracelet', 'Name/Letter Bracelet', 'bracelet', 750,
   'Spell out a name, a word, a little secret. Letter beads with pastel spacers.',
   'Acrylic letter beads, glass seed beads, elastic cord',
   'Keep away from water and perfume.',
   5, true, true),
  ('charm-bracelet', 'Cupcake Charm Bracelet', 'bracelet', 950,
   'Sweet enamel charms — a cupcake, a heart, a star — strung with sparkly beads.',
   'Enamel charms, glass beads, elastic cord',
   'Remove before showering. Store flat.',
   1, false, true),
  ('gemstone-bracelet', 'Gemstone Wrist Mala', 'bracelet', 1500,
   'Polished rose quartz and amethyst beads. A little calm on your wrist.',
   'Rose quartz, amethyst, stretch cord',
   'Rinse occasionally and dry fully. Recharge in moonlight (optional but sweet).',
   0, false, true),
  ('kids-bead-set', 'Kids Bead Set', 'bracelet', 450,
   'Two chunky, cheerful bracelets sized for small wrists. Very popular with very cool kids.',
   'Acrylic beads, strong elastic cord',
   'Wipe clean. Not suitable for children under 3.',
   3, false, false);

INSERT INTO product_colors (product_id, color_name, hex)
SELECT id, c.color_name, c.hex FROM products, (VALUES
  ('peach-keychain', 'pink', '#F2A7BB'), ('peach-keychain', 'orange', '#EFB078'),
  ('sunset-bouquet', 'orange', '#EFB078'), ('sunset-bouquet', 'yellow', '#F2CC5A'), ('sunset-bouquet', 'pink', '#F2A7BB'),
  ('bunny-plushie', 'cream', '#F5EAD8'), ('bunny-plushie', 'pink', '#F2A7BB'),
  ('lavender-tote', 'lavender', '#C4B2E0'), ('lavender-tote', 'sage', '#B7CDB4'),
  ('pastel-coasters', 'sage', '#B7CDB4'), ('pastel-coasters', 'cream', '#F5EAD8'), ('pastel-coasters', 'pink', '#F2A7BB'),
  ('butter-scrunchie', 'yellow', '#F2CC5A'), ('butter-scrunchie', 'cream', '#F5EAD8'),
  ('pastel-stretch', 'lavender', '#C4B2E0'), ('pastel-stretch', 'blue', '#93BFD6'), ('pastel-stretch', 'pink', '#F2A7BB'),
  ('evening-star', 'blue', '#93BFD6'), ('evening-star', 'gold', '#D9A94E'),
  ('name-bracelet', 'pink', '#F2A7BB'), ('name-bracelet', 'white', '#FAFAFA'), ('name-bracelet', 'blue', '#93BFD6'),
  ('charm-bracelet', 'pink', '#F2A7BB'), ('charm-bracelet', 'gold', '#D9A94E'),
  ('gemstone-bracelet', 'lavender', '#C4B2E0'), ('gemstone-bracelet', 'pink', '#F2A7BB'),
  ('kids-bead-set', 'yellow', '#F2CC5A'), ('kids-bead-set', 'green', '#8FBF8F'), ('kids-bead-set', 'blue', '#93BFD6')
) AS c(slug, color_name, hex) WHERE products.slug = c.slug;

INSERT INTO product_images (product_id, path, sort_order)
SELECT id, i.path, i.sort_order FROM products, (VALUES
  ('peach-keychain', '/placeholders/peach-keychain-1.svg', 1), ('peach-keychain', '/placeholders/peach-keychain-2.svg', 2),
  ('sunset-bouquet', '/placeholders/sunset-bouquet-1.svg', 1), ('sunset-bouquet', '/placeholders/sunset-bouquet-2.svg', 2), ('sunset-bouquet', '/placeholders/sunset-bouquet-3.svg', 3),
  ('bunny-plushie', '/placeholders/bunny-plushie-1.svg', 1), ('bunny-plushie', '/placeholders/bunny-plushie-2.svg', 2),
  ('lavender-tote', '/placeholders/lavender-tote-1.svg', 1), ('lavender-tote', '/placeholders/lavender-tote-2.svg', 2),
  ('pastel-coasters', '/placeholders/pastel-coasters-1.svg', 1), ('pastel-coasters', '/placeholders/pastel-coasters-2.svg', 2), ('pastel-coasters', '/placeholders/pastel-coasters-3.svg', 3),
  ('butter-scrunchie', '/placeholders/butter-scrunchie-1.svg', 1), ('butter-scrunchie', '/placeholders/butter-scrunchie-2.svg', 2),
  ('pastel-stretch', '/placeholders/pastel-stretch-1.svg', 1), ('pastel-stretch', '/placeholders/pastel-stretch-2.svg', 2),
  ('evening-star', '/placeholders/evening-star-1.svg', 1), ('evening-star', '/placeholders/evening-star-2.svg', 2), ('evening-star', '/placeholders/evening-star-3.svg', 3),
  ('name-bracelet', '/placeholders/name-bracelet-1.svg', 1), ('name-bracelet', '/placeholders/name-bracelet-2.svg', 2),
  ('charm-bracelet', '/placeholders/charm-bracelet-1.svg', 1), ('charm-bracelet', '/placeholders/charm-bracelet-2.svg', 2),
  ('gemstone-bracelet', '/placeholders/gemstone-bracelet-1.svg', 1), ('gemstone-bracelet', '/placeholders/gemstone-bracelet-2.svg', 2),
  ('kids-bead-set', '/placeholders/kids-bead-set-1.svg', 1), ('kids-bead-set', '/placeholders/kids-bead-set-2.svg', 2)
) AS i(slug, path, sort_order) WHERE products.slug = i.slug;