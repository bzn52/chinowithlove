import { defineConfig, loadEnv } from "vite";
import { BRAND, CURRENCY } from "./js/config.js";

const NAME = BRAND.BRAND_NAME;

const preconnectPages = [
  "/index.html",
  "/shop.html",
  "/product.html",
  "/checkout.html",
  "/manage-7x2k.html",
];

const pages = {
  "/index.html": {
    title: `${NAME} · Handmade crochet & beaded jewellery`,
    description:
      "Small-batch handmade crochet keychains, flowers, plushies and bags, plus beaded bracelets. One of a kind, made slowly by hand in Nepal.",
    url: "/",
    schema: "home",
  },
  "/shop.html": {
    title: `Shop handmade crochet & beaded bracelets · ${NAME}`,
    description:
      "Browse every handmade crochet keychain, flower, plushie, bag and beaded bracelet. Filter by color, price and availability. Most pieces are one of a kind.",
    url: "/shop.html",
  },
  "/product.html": {
    title: `Handmade piece · ${NAME}`,
    description: "Handmade crochet and beaded pieces, one of a kind.",
    url: "/product.html",
    type: "product",
  },
  "/custom.html": {
    title: `Custom crochet & beaded orders · ${NAME}`,
    description:
      "Order a made-to-order crochet or beaded piece. Choose the colors, type and size, and it is made by hand in 1 to 2 weeks.",
    url: "/custom.html",
  },
  "/about.html": {
    title: `About the maker · ${NAME}`,
    description: `The story behind ${NAME}: one person, one hook, and small-batch crochet and beaded jewellery made slowly by hand.`,
    url: "/about.html",
  },
  "/contact.html": {
    title: `Contact · ${NAME}`,
    description: `Questions about an order, shipping or a custom piece? Message ${NAME} on WhatsApp or Instagram.`,
    url: "/contact.html",
  },
  "/policies.html": {
    title: `Shipping, returns & privacy · ${NAME}`,
    description: `How ${NAME} ships, what to do if a piece arrives damaged, and how your details are handled.`,
    url: "/policies.html",
  },
  "/checkout.html": {
    title: `Checkout · ${NAME}`,
    description: `Complete your ${NAME} order.`,
    url: "/checkout.html",
    noindex: true,
  },
  "/404.html": {
    title: `Page not found · ${NAME}`,
    description: "This page could not be found.",
    url: "/404.html",
    noindex: true,
  },
  "/manage-7x2k.html": {
    title: `Admin · ${NAME}`,
    description: `${NAME} admin.`,
    url: "/manage-7x2k.html",
    noindex: true,
  },
};

const clean = (u) => u.replace(/\.html$/, "");

const escAttr = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
const escText = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const STRIP =
  /<meta\s+(?:name="(?:description|robots|twitter:[^"]*)"|property="og:[^"]*")[\s\S]*?\/>\s*/g;
const ICON = /<link\s+rel="icon"[\s\S]*?\/>\s*/g;
const ICONS =
  '<link rel="icon" type="image/png" href="/favicon.png" />\n    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />';
const CANONICAL = /<link\s+rel="canonical"[\s\S]*?\/>\s*/g;

const schemaFor = (kind, site) => {
  if (kind !== "home") return "";
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: NAME,
      description: BRAND.TAGLINE,
      ...(site ? { url: site, logo: `${site}/logo.png` } : {}),
      sameAs: [
        `https://instagram.com/${BRAND.INSTAGRAM_HANDLE}`,
        `https://www.tiktok.com/@${BRAND.TIKTOK_HANDLE}`,
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: NAME,
      ...(site ? { url: site } : {}),
    },
  ];
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
};

const seo = (site) => ({
  name: "seo",
  transformIndexHtml(html, ctx) {
    const key = ctx.path === "/" ? "/index.html" : ctx.path;
    const page = pages[key];
    html = html.replace(ICON, `${ICONS}\n    `);
    if (!page) return html;

    const tags = [
      `<title>${escText(page.title)}</title>`,
      `<meta name="description" content="${escAttr(page.description)}" />`,
      `<meta name="robots" content="${page.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"}" />`,
    ];

    if (!page.noindex) {
      tags.push(
        `<meta property="og:site_name" content="${escAttr(NAME)}" />`,
        `<meta property="og:type" content="${page.type || "website"}" />`,
        `<meta property="og:title" content="${escAttr(page.title)}" />`,
        `<meta property="og:description" content="${escAttr(page.description)}" />`,
        `<meta property="og:locale" content="en_US" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="${escAttr(page.title)}" />`,
        `<meta name="twitter:description" content="${escAttr(page.description)}" />`,
      );
      if (site) {
        tags.push(
          `<link rel="canonical" href="${site}${clean(page.url)}" />`,
          `<meta property="og:url" content="${site}${clean(page.url)}" />`,
          `<meta property="og:image" content="${site}/og-image.jpg" />`,
          `<meta name="twitter:image" content="${site}/og-image.jpg" />`,
        );
      }
      const schema = schemaFor(page.schema, site);
      if (schema) tags.push(schema);
    }

    return html
      .replace(STRIP, "")
      .replace(CANONICAL, "")
      .replace(/<title>[\s\S]*?<\/title>/, tags.join("\n    "));
  },
});

const supabasePreconnect = (url) => ({
  name: "supabase-preconnect",
  transformIndexHtml(_html, ctx) {
    if (!url || !preconnectPages.includes(ctx.path)) return [];
    return [
      {
        tag: "link",
        attrs: { rel: "preconnect", href: url, crossorigin: true },
        injectTo: "head-prepend",
      },
    ];
  },
});

const crawlFiles = (env, site) => ({
  name: "crawl-files",
  async generateBundle() {
    if (!site) return;

    const urls = Object.entries(pages)
      .filter(([, p]) => !p.noindex && p.url !== "/product.html")
      .map(([, p]) => ({ loc: `${site}${clean(p.url)}` }));

    const key = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_KEY;
    if (env.VITE_SUPABASE_URL && key) {
      try {
        const res = await fetch(
          `${env.VITE_SUPABASE_URL}/rest/v1/products?select=slug,created_at&is_active=eq.true&order=created_at.desc`,
          { headers: { apikey: key, Authorization: `Bearer ${key}` } },
        );
        if (res.ok)
          (await res.json()).forEach((p) =>
            urls.push({
              loc: `${site}/product?slug=${encodeURIComponent(p.slug)}`,
              lastmod: String(p.created_at || "").slice(0, 10),
            }),
          );
      } catch {}
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url><loc>${escText(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`,
      )
      .join("\n")}\n</urlset>\n`;

    this.emitFile({ type: "asset", fileName: "sitemap.xml", source: xml });
    this.emitFile({
      type: "asset",
      fileName: "robots.txt",
      source: `User-agent: *\nAllow: /\nDisallow: /checkout\n\nSitemap: ${site}/sitemap.xml\n`,
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const site = (env.VITE_SITE_URL || "").replace(/\/+$/, "");
  return {
    plugins: [
      seo(site),
      supabasePreconnect(env.VITE_SUPABASE_URL),
      crawlFiles(env, site),
    ],
    build: {
      target: "es2022",
      rollupOptions: {
        input: {
          main: "index.html",
          shop: "shop.html",
          product: "product.html",
          checkout: "checkout.html",
          custom: "custom.html",
          about: "about.html",
          contact: "contact.html",
          admin: "manage-7x2k.html",
          notfound: "404.html",
          policies: "policies.html",
        },
      },
    },
  };
});
