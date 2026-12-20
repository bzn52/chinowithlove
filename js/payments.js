import { placeOrder, friendlyError } from "../src/lib/api.js";
import { BRAND } from "./config.js";
import { money } from "./ui.js";

const BRAND_WA_NUMBER = BRAND.WHATSAPP_NUMBER;

export function buildMessage(order, orderId) {
  const items = order.lines.map(
    (l) =>
      `${l.name}${l.color ? ` (${l.color})` : ""}${l.qty > 1 ? ` ×${l.qty}` : ""}`,
  );
  const list =
    items.length > 1
      ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
      : items[0];
  const total = order.lines.reduce((s, l) => s + l.price * l.qty, 0);
  return [
    `Hi! I want to order ${list}.`,
    ``,
    `Total: ${money(total)}`,
    `Name: ${order.name}`,
    `Address: ${order.address}`,
    ...(orderId ? [`Order #${orderId}`] : []),
  ].join("\n");
}

export function whatsappUrl(order, orderId) {
  return `https://wa.me/${BRAND_WA_NUMBER}?text=${encodeURIComponent(buildMessage(order, orderId))}`;
}

export const PAYMENT_METHODS = [
  {
    id: "whatsapp",
    label: "Place order via WhatsApp",
    note: "Opens WhatsApp with your order ready to send. We confirm stock, total and payment details in chat.",
    tag: "default",
    async submit(order, els) {
      let result;
      try {
        result = await placeOrder({
          name: order.name,
          phone: order.phone,
          address: order.address,
          notes: order.notes || "",
          paymentMethod: "whatsapp",
          items: order.lines.map((l) => ({ id: l.id, qty: l.qty })),
          honeypot: order.honeypot || "",
        });
      } catch (e) {
        els.error(friendlyError(e));
        return false;
      }

      const url = whatsappUrl(order, result.orderId);
      els.open(url);
      return { orderId: result.orderId, url };
    },
  },
];
