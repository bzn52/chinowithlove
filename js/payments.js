import { placeOrder, friendlyError } from "../src/lib/api.js";
import { BRAND } from "./config.js";
import { money } from "./ui.js";

const BRAND_WA_NUMBER = BRAND.WHATSAPP_NUMBER;

export function buildMessage(order, orderId) {
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const items = order.lines.map(
    (l) => `• ${l.name}${l.color ? ` (${cap(l.color)})` : ""} × ${l.qty}`,
  );
  const total = order.lines.reduce((s, l) => s + l.price * l.qty, 0);
  return [
    `*New Order${orderId ? ` #${orderId}` : ""}*`,
    ``,
    ...items,
    ``,
    `*Total: ${money(total)}*`,
    ``,
    `Name: ${order.name}`,
    `Address: ${order.address}`,
    ...(order.notes ? [`Note: ${order.notes}`] : []),
    ``,
    `Please confirm. Thank you!`,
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
        console.error(e);
        els.error(e && e.message ? e.message : friendlyError(e));
        return false;
      }

      const url = whatsappUrl(order, result.orderId);
      els.open(url);
      return { orderId: result.orderId, url };
    },
  },
];
