import { defineConfig, loadEnv } from "vite";

const preconnectPages = [
  "/index.html",
  "/shop.html",
  "/product.html",
  "/checkout.html",
  "/admin.html",
];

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

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [supabasePreconnect(env.VITE_SUPABASE_URL)],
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
          faq: "faq.html",
          admin: "admin.html",
        },
      },
    },
  };
});
