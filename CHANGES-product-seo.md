# Product SEO: changes

New: src/lib/product-slug.ts, src/lib/product-seo.ts, src/lib/sitemap-data.ts, src/components/ProductLinks.tsx,
     src/app/[username]/[product]/page.tsx, src/app/sitemap.xml/route.ts, src/app/sitemap-pages/[page]/route.ts,
     src/app/sitemap-products/[page]/route.ts, tests/product-seo.test.ts
Edited (2 lines): src/app/[username]/page.tsx  (import + <ProductLinks/> after the template on the live business page)
DELETE: src/app/sitemap.ts   (replaced by the three sitemap route handlers; /sitemap.xml keeps its address)
No database, payment, auth, middleware, robots or template changes.
Run: NODE_PATH=<folder with @supabase/supabase-js> npx tsx tests/product-seo.test.ts   (with real node_modules installed, plain `npx tsx tests/product-seo.test.ts`)
