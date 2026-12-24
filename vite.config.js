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

const CATS = {
  crochet: { label: "Crochet", single: "Crochet", page: "/crochet" },
  bracelet: {
    label: "Bracelets",
    single: "Beaded Bracelet",
    page: "/bracelets",
  },
};
const BUCKET = "product-images";

const pages = {
  "/index.html": {
    title: `Handmade Crochet & Bracelets in Nepal | ${NAME}`,
    description: `${NAME} is a Kathmandu-based online shop for handmade crochet and beaded bracelets. Small batches, custom orders welcome.`,
    url: "/",
    schema: "home",
  },
  "/shop.html": {
    title: `Shop Handmade Crochet & Beaded Bracelets | ${NAME}`,
    description:
      "Browse every handmade crochet piece and beaded bracelet from Kathmandu, Nepal. Filter by color, price and availability. Most pieces are one of a kind.",
    url: "/shop.html",
  },
  "/crochet.html": {
    title: `Handmade Crochet Items in Nepal | ${NAME}`,
    description:
      "Shop handmade crochet, made by hand in Kathmandu, Nepal. Small batches, and custom colors on request.",
    url: "/crochet.html",
    category: "crochet",
  },
  "/bracelets.html": {
    title: `Handmade Beaded Bracelets in Nepal | ${NAME}`,
    description:
      "Shop handmade beaded bracelets made by hand in Kathmandu, Nepal. Unique designs, small batches, and custom colors on request.",
    url: "/bracelets.html",
    category: "bracelet",
  },
  "/product.html": {
    title: `Handmade piece | ${NAME}`,
    description: "Handmade crochet and beaded pieces from Kathmandu, Nepal.",
    url: "/product.html",
    type: "product",
  },
  "/custom.html": {
    title: `Custom Crochet & Bracelet Orders in Nepal | ${NAME}`,
    description:
      "Order a made-to-order crochet piece or beaded bracelet in your own colors. Handmade in Kathmandu, Nepal. Tell us your idea and we'll make it.",
    url: "/custom.html",
  },
  "/about.html": {
    title: `About ${NAME} | Handmade in Kathmandu, Nepal`,
    description: `The story behind ${NAME}: a small team making crochet and beaded bracelets slowly by hand in Kathmandu, Nepal.`,
    url: "/about.html",
  },
  "/contact.html": {
    title: `Contact ${NAME} | Orders & Custom Requests`,
    description: `Questions about an order, shipping or a custom piece? Message ${NAME} on WhatsApp or Instagram. Online shop based in Kathmandu, Nepal.`,
    url: "/contact.html",
  },
  "/policies.html": {
    title: `Shipping, Returns & Privacy | ${NAME}`,
    description: `How ${NAME} ships, what to do if a piece arrives damaged, and how your details are handled.`,
    url: "/policies.html",
  },
  "/checkout.html": {
    title: `Checkout | ${NAME}`,
    description: `Complete your ${NAME} order.`,
    url: "/checkout.html",
    noindex: true,
  },
  "/404.html": {
    title: `Page not found | ${NAME}`,
    description: "This page could not be found.",
    url: "/404.html",
    noindex: true,
  },
  "/manage-7x2k.html": {
    title: `Admin | ${NAME}`,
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
const ld = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
const plain = (s) =>
  String(s)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const money = (n) => `${CURRENCY.symbol} ${Number(n).toLocaleString("en-US")}`;
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

const STRIP =
  /<meta\s+(?:name="(?:description|robots|twitter:[^"]*)"|property="og:[^"]*")[\s\S]*?\/>\s*/g;
const ICON = /<link\s+rel="icon"[\s\S]*?\/>\s*/g;
const ICONS =
  '<link rel="icon" type="image/png" href="/favicon.png" />\n    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />';
const CANONICAL = /<link\s+rel="canonical"[\s\S]*?\/>\s*/g;
const HREFLANG = /<link\s+rel="alternate"\s+hreflang[\s\S]*?\/>\s*/g;

const orgSchema = (site) => ({
  "@context": "https://schema.org",
  "@type": ["Organization", "OnlineStore"],
  "@id": site ? `${site}/#organization` : undefined,
  name: NAME,
  description: `${NAME} is an online shop in Kathmandu, Nepal selling handmade crochet items and beaded bracelets, with custom orders.`,
  slogan: BRAND.TAGLINE,
  ...(site
    ? { url: site, logo: `${site}/logo.png`, image: `${site}/og-image.jpg` }
    : {}),
  address: {
    "@type": "PostalAddress",
    addressLocality: "Kathmandu",
    addressCountry: "NP",
  },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    telephone: `+${BRAND.WHATSAPP_NUMBER}`,
    availableLanguage: ["English", "Nepali"],
    ...(BRAND.EMAIL ? { email: BRAND.EMAIL } : {}),
  },
  currenciesAccepted: CURRENCY.code,
  knowsAbout: [
    "handmade crochet",
    "beaded bracelets",
    "custom crochet orders",
    "amigurumi",
    "handmade jewellery in Nepal",
  ],
  sameAs: [
    `https://instagram.com/${BRAND.INSTAGRAM_HANDLE}`,
    `https://www.tiktok.com/@${BRAND.TIKTOK_HANDLE}`,
  ],
});

const crumbs = (items, site) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: `${site}${path}`,
  })),
});

const faqSchema = (html) => {
  const out = [];
  const re =
    /<details class="faq-item[^"]*"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<div class="faq-item__body">([\s\S]*?)<\/div>\s*<\/details>/g;
  let m;
  while ((m = re.exec(html))) {
    const q = plain(m[1]);
    const a = plain(m[2]);
    if (q && a)
      out.push({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      });
  }
  return out.length
    ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: out }
    : null;
};

const headTags = (page, site, html = "") => {
  const url = clean(page.url);
  const tags = [
    `<title>${escText(page.title)}</title>`,
    `<meta name="description" content="${escAttr(page.description)}" />`,
    `<meta name="robots" content="${page.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1"}" />`,
  ];
  if (page.noindex) return tags;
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
    const img = page.image || `${site}/og-image.jpg`;
    tags.push(
      `<link rel="canonical" href="${site}${url}" />`,
      `<link rel="alternate" hreflang="en-NP" href="${site}${url}" />`,
      `<link rel="alternate" hreflang="x-default" href="${site}${url}" />`,
      `<meta property="og:url" content="${site}${url}" />`,
      `<meta property="og:image" content="${escAttr(img)}" />`,
      `<meta name="twitter:image" content="${escAttr(img)}" />`,
    );
    if (page.imageAlt)
      tags.push(
        `<meta property="og:image:alt" content="${escAttr(page.imageAlt)}" />`,
      );
  }
  if (site && page.schema === "home") {
    tags.push(
      ld([
        orgSchema(site),
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: NAME,
          url: site,
          inLanguage: "en",
          publisher: { "@id": `${site}/#organization` },
          potentialAction: {
            "@type": "SearchAction",
            target: `${site}/shop?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
      ]),
    );
  }
  if (site && page.crumbs) tags.push(ld(crumbs(page.crumbs, site)));
  const faq = faqSchema(html);
  if (faq) tags.push(ld(faq));
  return tags;
};

const seo = (site) => ({
  name: "seo",
  transformIndexHtml(html, ctx) {
    const key = ctx.path === "/" ? "/index.html" : ctx.path;
    const page = pages[key];
    html = html.replace(ICON, `${ICONS}\n    `);
    if (!page) return html;
    const tags = headTags(
      {
        ...page,
        crumbs:
          page.category && site
            ? [
                ["Home", "/"],
                [CATS[page.category].label, CATS[page.category].page],
              ]
            : page.crumbs,
      },
      site,
      html,
    );
    return html
      .replace(STRIP, "")
      .replace(CANONICAL, "")
      .replace(HREFLANG, "")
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

let catalogPromise;
const getCatalog = (env) => {
  if (catalogPromise) return catalogPromise;
  catalogPromise = (async () => {
    const base = env.VITE_SUPABASE_URL;
    const key = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_KEY;
    if (!base || !key) {
      console.warn("[seo] Supabase env missing: no product pages generated");
      return [];
    }
    try {
      const res = await fetch(
        `${base}/rest/v1/products?select=id,name,slug,category,price,description,materials,care,stock,is_new,created_at,product_images(path,sort_order),product_colors(color_name)&is_active=eq.true&order=created_at.desc`,
        { headers: { apikey: key, Authorization: `Bearer ${key}` } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const url = (path) =>
        /^(https?:|\/)/.test(path)
          ? path
          : `${base}/storage/v1/object/public/${BUCKET}/${path}`;
      const thumb = (path) =>
        /\.webp$/.test(path) && !/-s\.webp$/.test(path)
          ? path.replace(/\.webp$/, "-s.webp")
          : path;
      return (await res.json()).map((p) => {
        const photos = [...(p.product_images || [])]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((i) => i.path)
          .filter(Boolean);
        return {
          ...p,
          price: Number(p.price),
          images: photos.map(url),
          thumb: photos[0] ? url(thumb(photos[0])) : "",
          colors: (p.product_colors || []).map((c) => c.color_name),
        };
      });
    } catch (e) {
      console.warn(`[seo] Could not load products: ${e.message}`);
      return [];
    }
  })();
  return catalogPromise;
};

const cardHtml = (p) => {
  const cat = CATS[p.category];
  const alt = `${p.name}, handmade ${cat ? cat.single.toLowerCase() : "piece"} from Nepal`;
  return `<a class="card" href="/product/${escAttr(p.slug)}" aria-label="${escAttr(p.name)}, ${escAttr(money(p.price))}">
    <div class="card__media">${p.thumb ? `<img src="${escAttr(p.thumb)}" alt="${escAttr(alt)}" width="400" height="400" loading="lazy" decoding="async">` : ""}</div>
    <div class="card__body">
      <h3 class="card__name">${escText(p.name)}</h3>
      <span class="card__cat">${escText(cat ? cat.label : p.category)}</span>
      <span class="card__price">${p.stock > 0 ? escText(money(p.price)) : "Sold out"}</span>
    </div>
  </a>`;
};

const catalogPages = (env, site) => ({
  name: "catalog-pages",
  transformIndexHtml: {
    order: "post",
    async handler(html, ctx) {
      const page = pages[ctx.path];
      if (!page || !page.category || !html.includes("<!--PRODUCT_GRID-->"))
        return html;
      const list = (await getCatalog(env)).filter(
        (p) => p.category === page.category,
      );
      const grid = list.length
        ? `<div class="grid-products">${list.map(cardHtml).join("\n")}</div>`
        : `<p class="empty">New pieces are being made. Check back soon, or <a href="/custom" class="link-accent">request a custom piece</a>.</p>`;
      let out = html.replace("<!--PRODUCT_GRID-->", grid);
      if (site && list.length) {
        out = out.replace(
          "</head>",
          `  ${ld({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: page.title,
            itemListElement: list.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${site}/product/${p.slug}`,
              name: p.name,
            })),
          })}\n  </head>`,
        );
      }
      return out;
    },
  },
});

const productPage = (p, site) => {
  const cat = CATS[p.category] || {
    label: p.category,
    single: "Piece",
    page: "/shop",
  };
  const summary = plain(p.description || "");
  const desc = cut(
    summary.length >= 80
      ? summary
      : `${p.name}. ${summary ? `${summary} ` : ""}Handmade ${cat.single.toLowerCase()} from Kathmandu, Nepal by ${NAME}.`,
    158,
  );
  return {
    title: `${p.name} | Handmade ${cat.single} | ${NAME}`,
    description: desc,
    url: `/product/${p.slug}`,
    type: "product",
    image: p.images[0],
    imageAlt: p.name,
    crumbs: [
      ["Home", "/"],
      [cat.label, cat.page],
      [p.name, `/product/${p.slug}`],
    ],
    summary: summary || desc,
    cat,
  };
};

const productSchema = (p, pg, site) => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: p.name,
  description: pg.summary,
  sku: p.slug,
  category: pg.cat.label,
  url: `${site}/product/${p.slug}`,
  brand: { "@type": "Brand", name: NAME },
  ...(p.images.length ? { image: p.images } : {}),
  ...(p.colors.length ? { color: p.colors.join(", ") } : {}),
  ...(p.materials ? { material: p.materials } : {}),
  offers: {
    "@type": "Offer",
    url: `${site}/product/${p.slug}`,
    price: p.price.toFixed(2),
    priceCurrency: CURRENCY.code,
    itemCondition: "https://schema.org/NewCondition",
    availability:
      p.stock > 0
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    seller: { "@type": "Organization", name: NAME, url: site },
  },
});

const productStatic = (p, pg) => {
  const alt = `${p.name}, handmade ${pg.cat.single.toLowerCase()} from Nepal`;
  const lines = [
    p.materials &&
      `<li><span><strong>Materials:</strong> ${escText(p.materials)}</span></li>`,
    p.care && `<li><span><strong>Care:</strong> ${escText(p.care)}</span></li>`,
    `<li><span>${p.stock > 0 ? "In stock" : "Sold out"}. Handmade in Kathmandu, Nepal.</span></li>`,
  ].filter(Boolean);
  return {
    crumbs: `<a href="/shop">Shop</a><span aria-hidden="true">/</span><a href="${pg.cat.page}">${escText(pg.cat.label)}</a><span aria-hidden="true">/</span><span aria-current="page">${escText(p.name)}</span>`,
    head: `<h1>${escText(p.name)}</h1><p class="pdp__price">${escText(money(p.price))}</p>`,
    gallery: p.images[0]
      ? `<div class="gallery"><div class="carousel"><div class="carousel__track"><div class="img-shell is-loaded"><img src="${escAttr(p.images[0])}" alt="${escAttr(alt)}" fetchpriority="high" decoding="async"></div></div></div></div>`
      : "",
    info: `<p class="pdp__desc">${escText(pg.summary)}</p><ul class="pdp__meta">${lines.join("")}</ul><p><a class="link-accent" href="/custom">Want this in your own colors? Request a custom piece</a></p>`,
  };
};

const crawlFiles = (env, site) => ({
  name: "crawl-files",
  enforce: "post",
  generateBundle: {
    order: "post",
    async handler(_opts, bundle) {
      if (!site) return;
      const products = await getCatalog(env);

      const urls = Object.entries(pages)
        .filter(([, p]) => !p.noindex && p.url !== "/product.html")
        .map(([, p]) => ({ loc: `${site}${clean(p.url)}` }));
      products.forEach((p) =>
        urls.push({
          loc: `${site}/product/${p.slug}`,
          lastmod: String(p.created_at || "").slice(0, 10),
          images: p.images.slice(0, 5),
        }),
      );

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls
        .map(
          (u) =>
            `  <url><loc>${escText(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}${(u.images || []).map((i) => `<image:image><image:loc>${escText(i)}</image:loc></image:image>`).join("")}</url>`,
        )
        .join("\n")}\n</urlset>\n`;
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: xml });

      const bots = [
        "Googlebot",
        "Bingbot",
        "GPTBot",
        "OAI-SearchBot",
        "ChatGPT-User",
        "ClaudeBot",
        "Claude-SearchBot",
        "Claude-User",
        "PerplexityBot",
        "Perplexity-User",
        "Google-Extended",
        "Applebot",
      ];
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nAllow: /\nDisallow: /checkout\n\n${bots.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /checkout\n`).join("\n")}\nSitemap: ${site}/sitemap.xml\n`,
      });

      const llms = [
        `# ${NAME}`,
        ``,
        `> ${NAME} is an online-only shop in Kathmandu, Nepal selling handmade crochet items and handmade beaded bracelets. Custom orders are welcome. Prices are in Nepalese rupees (${CURRENCY.code}). Orders are confirmed on WhatsApp.`,
        ``,
        `## Pages`,
        `- [Shop all](${site}/shop): every handmade crochet piece and beaded bracelet`,
        `- [Handmade crochet](${site}/crochet): handmade crochet items`,
        `- [Handmade beaded bracelets](${site}/bracelets): beaded bracelets`,
        `- [Custom orders](${site}/custom): made-to-order pieces in your colors`,
        `- [About](${site}/about): who we are`,
        `- [Contact](${site}/contact): WhatsApp, Instagram and TikTok`,
        `- [Shipping, returns and privacy](${site}/policies)`,
        ``,
        `## Products`,
        ...products.map((p) => {
          const pg = productPage(p, site);
          return `- [${p.name}](${site}/product/${p.slug}): ${money(p.price)}, ${pg.cat.label.toLowerCase()}${p.stock > 0 ? "" : ", sold out"}. ${cut(pg.summary, 140)}`;
        }),
        ``,
      ].join("\n");
      this.emitFile({ type: "asset", fileName: "llms.txt", source: llms });

      const tpl = bundle["product.html"];
      if (!tpl || typeof tpl.source !== "string") return;
      for (const p of products) {
        if (!/^[a-z0-9][a-z0-9-_]*$/i.test(p.slug)) continue;
        const pg = productPage(p, site);
        const st = productStatic(p, pg);
        const head = headTags({ ...pg, crumbs: undefined }, site).join(
          "\n    ",
        );
        const jsonld = JSON.stringify([
          productSchema(p, pg, site),
          crumbs(pg.crumbs, site),
        ]).replace(/</g, "\\u003c");
        let html = tpl.source
          .replace(STRIP, "")
          .replace(CANONICAL, "")
          .replace(HREFLANG, "")
          .replace(
            /<script type="application\/ld\+json" id="product-jsonld">[\s\S]*?<\/script>/,
            () =>
              `<script type="application/ld+json" id="product-jsonld">${jsonld}</script>`,
          )
          .replace(/<title>[\s\S]*?<\/title>/, head)
          .replace("<head>", '<head>\n    <base href="/" />')
          .replace(/(<nav[^>]*data-crumbs[^>]*>)(<\/nav>)/, `$1${st.crumbs}$2`)
          .replace(/(<div[^>]*data-pdp-head[^>]*>)(<\/div>)/, `$1${st.head}$2`)
          .replace(
            /(<div[^>]*data-pdp-gallery[^>]*>)(<\/div>)/,
            `$1${st.gallery}$2`,
          )
          .replace(/(<div[^>]*data-pdp-info[^>]*>)(<\/div>)/, `$1${st.info}$2`);
        this.emitFile({
          type: "asset",
          fileName: `product/${p.slug}.html`,
          source: html,
        });
      }
    },
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const site = (env.VITE_SITE_URL || "https://chinowithlove.com").replace(
    /\/+$/,
    "",
  );
  return {
    plugins: [
      seo(site),
      catalogPages(env, site),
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
          crochet: "crochet.html",
          bracelets: "bracelets.html",
        },
      },
    },
  };
});
