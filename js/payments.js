import { placeOrder, friendlyError } from "../src/lib/api.js";
import { BRAND } from "./config.js";
import { money } from "./ui.js";

const BRAND_WA_NUMBER = BRAND.WHATSAPP_NUMBER;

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

      const lines = order.lines
        .map(
          (l) =>
            `• ${l.qty}× ${l.name}${l.color ? ` (${l.color})` : ""} — ${money(l.price * l.qty)}`,
        )
        .join("\n");
      const msg = [
        `Hi! I just placed order #${result.orderId} on your website:`,
        ``,
        lines,
        ``,
        `Total: ${money(result.total)}`,
        ``,
        `Name: ${order.name}`,
        `Phone: ${order.phone}`,
        `Address: ${order.address}`,
      ].join("\n");
      window.open(
        `https://wa.me/${BRAND_WA_NUMBER}?text=${encodeURIComponent(msg)}`,
        "_blank",
        "noopener",
      );
      return true;
    },
  },
  {
    id: "esewa",
    label: "eSewa / Khalti",
    note: "Pay with your eSewa or Khalti wallet once the gateway is connected.",
    tag: "coming soon",
    submit(_order, els) {
      els.error(
        "Wallet payments are not set up yet. Please use WhatsApp checkout for now.",
      );
      return false;
    },
  },
  {
    id: "card",
    label: "Pay via card",
    note: "Pay securely with a debit or credit card once the gateway is connected.",
    tag: "coming soon",
    submit(_order, els) {
      els.error(
        "Card payments are not set up yet. Please use WhatsApp checkout for now.",
      );
      return false;
    },
  },
];
