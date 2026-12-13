/*
# create_order RPC — transactional order placement with stock locks

1. New Functions
- `create_order(customer_name text, phone text, address text, notes text,
   payment_method text, items jsonb, honeypot text)` RETURNS TABLE(order_id bigint, total numeric)
  * SECURITY DEFINER so anon visitors can place orders without direct table grants.
  * Runs atomically: validates input, locks product rows (SELECT ... FOR UPDATE),
    re-checks stock (prevents double-selling one-of-a-kind items), takes prices
    from the products table (ignores client-sent prices), decrements stock,
    inserts the order + order_items, returns the order id and total.
  * Rejects with a descriptive error (raised exception) on any validation or
    stock problem, so the front end can show a friendly message.

2. Security
- Default PUBLIC execute privilege is revoked.
- EXECUTE granted to anon and authenticated only.
- search_path pinned to public to avoid function-hijacking via schema tricks.
*/

CREATE OR REPLACE FUNCTION create_order(
  p_customer_name text,
  p_phone         text,
  p_address       text,
  p_notes         text,
  p_payment_method text,
  p_items         jsonb,
  p_honeypot      text
)
RETURNS TABLE (order_id bigint, total numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id   bigint;
  v_total      numeric(10,2) := 0;
  v_item       jsonb;
  v_product    products%ROWTYPE;
  v_qty        integer;
  v_records    integer;
BEGIN
  -- Honeypot: real users leave this empty; bots fill it in
  IF p_honeypot IS NOT NULL AND length(trim(p_honeypot)) > 0 THEN
    RAISE EXCEPTION 'Honeypot triggered';
  END IF;

  -- Input validation
  IF p_customer_name IS NULL OR length(trim(p_customer_name)) < 2
     OR length(trim(p_customer_name)) > 120 THEN
    RAISE EXCEPTION 'Please enter a valid name (2-120 characters).';
  END IF;

  IF p_phone IS NULL OR p_phone !~ '^[+]?[0-9()\-\s]{7,20}$' THEN
    RAISE EXCEPTION 'Please enter a valid phone number (7-20 characters).';
  END IF;

  IF p_address IS NULL OR length(trim(p_address)) < 10
     OR length(trim(p_address)) > 500 THEN
    RAISE EXCEPTION 'Please enter a complete shipping address (at least 10 characters).';
  END IF;

  IF p_notes IS NOT NULL AND length(p_notes) > 500 THEN
    RAISE EXCEPTION 'Notes are too long (max 500 characters).';
  END IF;

  IF p_payment_method NOT IN ('whatsapp','cod','esewa','khalti') THEN
    RAISE EXCEPTION 'Unsupported payment method.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your basket is empty.';
  END IF;

  IF jsonb_array_length(p_items) > 20 THEN
    RAISE EXCEPTION 'Too many items in one order (max 20).';
  END IF;

  -- Validate item shapes and quantities before touching stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    IF v_item->>'id' IS NULL OR v_item->>'qty' IS NULL THEN
      RAISE EXCEPTION 'Malformed basket item.';
    END IF;
    v_qty := (v_item->>'qty')::int;
    IF v_qty < 1 OR v_qty > 10 THEN
      RAISE EXCEPTION 'Quantities must be between 1 and 10.';
    END IF;
  END LOOP;

  -- Work in a consistent order to avoid deadlocks
  CREATE TEMP TABLE tmp_items (
    product_id bigint,
    qty        integer
  ) ON COMMIT DROP;

  INSERT INTO tmp_items (product_id, qty)
  SELECT (v_item->>'id')::bigint, (v_item->>'qty')::int
  FROM jsonb_array_elements(p_items) AS v_item;

  -- Sum duplicate product lines so per-product stock checks are accurate
  CREATE TEMP TABLE tmp_agg AS
  SELECT product_id, SUM(qty) AS qty
  FROM tmp_items
  GROUP BY product_id;
  ALTER TABLE tmp_agg ADD PRIMARY KEY (product_id);

  SELECT COUNT(*) INTO v_records FROM tmp_agg;
  IF v_records <> (SELECT COUNT(DISTINCT (v_item->>'id')) FROM jsonb_array_elements(p_items)) THEN
    RAISE EXCEPTION 'Basket items could not be processed.';
  END IF;

  -- Lock the product rows FOR UPDATE so concurrent checkouts can't oversell
  CREATE TEMP TABLE tmp_locked AS
  SELECT p.*
  FROM products p
  JOIN tmp_agg t ON t.product_id = p.id
  ORDER BY p.id
  FOR UPDATE OF p;

  -- Validate and price each line from the DB (never trust client prices)
  FOR v_product IN
    SELECT p.*
    FROM products p
    JOIN tmp_agg t ON t.product_id = p.id
    ORDER BY p.id
  LOOP
    IF NOT v_product.is_active THEN
      RAISE EXCEPTION 'One of the items in your basket is no longer available.';
    END IF;

    SELECT qty INTO v_qty FROM tmp_agg WHERE product_id = v_product.id;

    IF v_product.stock <= 0 THEN
      RAISE EXCEPTION '"%" has just sold out - please remove it to continue.', v_product.name;
    END IF;

    IF v_qty > v_product.stock THEN
      IF v_product.stock = 1 THEN
        RAISE EXCEPTION 'Only 1 "%" left - please lower the quantity.', v_product.name;
      ELSE
        RAISE EXCEPTION 'Only % left of "%" - please lower the quantity.',
          v_product.stock, v_product.name;
      END IF;
    END IF;

    v_total := v_total + (v_product.price * v_qty);
  END LOOP;

  -- Insert the order
  INSERT INTO orders (customer_name, phone, address, notes, payment_method, total)
  VALUES (
    trim(p_customer_name),
    trim(p_phone),
    trim(p_address),
    coalesce(trim(p_notes), ''),
    p_payment_method,
    v_total
  )
  RETURNING id INTO v_order_id;

  -- Insert line items and decrement stock
  FOR v_product IN
    SELECT p.* FROM products p
    JOIN tmp_agg t ON t.product_id = p.id
    ORDER BY p.id
  LOOP
    SELECT qty INTO v_qty FROM tmp_agg WHERE product_id = v_product.id;

    INSERT INTO order_items (order_id, product_id, qty, price_at_purchase)
    VALUES (v_order_id, v_product.id, v_qty, v_product.price);

    UPDATE products SET stock = stock - v_qty WHERE id = v_product.id;
  END LOOP;

  RETURN QUERY SELECT v_order_id, v_total;
END;
$$;

REVOKE EXECUTE ON FUNCTION create_order(text, text, text, text, text, jsonb, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION create_order(text, text, text, text, text, jsonb, text) FROM anon;
GRANT EXECUTE ON FUNCTION create_order(text, text, text, text, text, jsonb, text) TO anon, authenticated;
