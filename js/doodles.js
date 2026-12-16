const ICONS = {
  yarn: "record-circle",
  hook: "pencil",
  heart: "heart",
  sparkle: "stars",
  flower: "flower1",
  bag: "bag-heart",
  bracelet: "gem",
  truck: "truck",
  chat: "chat-heart",
  ig: "instagram",
  wa: "whatsapp",
  mail: "envelope-heart",
  check: "check-lg",
  leaf: "tree",
};

export function doodle(name) {
  const icon = ICONS[name];
  return icon ? `<i class="bi bi-${icon}" aria-hidden="true"></i>` : "";
}

export function hydrateDoodles(root = document) {
  root.querySelectorAll("[data-doodle]").forEach((el) => {
    el.innerHTML = doodle(el.dataset.doodle);
  });
}
