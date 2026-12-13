/* Cart stored in localStorage — only product id + qty + chosen color.
   Live price and stock come from the database (via getProductsByIds) when
   the cart opens, so quantities can never exceed real stock. */

const KEY = 'zeroth.cart.v3';

export function loadCart() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; }
  catch { return []; }
}

function save(cart) {
  localStorage.setItem(KEY, JSON.stringify(cart));
  document.dispatchEvent(new CustomEvent('cart:change'));
}

export function addToCart(id, qty = 1, stock = Infinity, color = '') {
  const cart = loadCart();
  const line = cart.find((l) => l.id === id);
  const current = line ? line.qty : 0;
  const next = Math.min(current + qty, stock);
  if (next === current) return false; // already at max stock
  if (line) { line.qty = next; if (color) line.color = color; }
  else cart.push({ id, qty: next, color });
  save(cart);
  return true;
}

export function setQty(id, qty, stock = Infinity) {
  const cart = loadCart();
  const line = cart.find((l) => l.id === id);
  if (!line) return;
  line.qty = Math.min(Math.max(1, qty), stock);
  save(cart);
}

export function removeFromCart(id) {
  save(loadCart().filter((l) => l.id !== id));
}

export function clearCart() {
  save([]);
}

export function cartCount() {
  return loadCart().reduce((n, l) => n + l.qty, 0);
}
