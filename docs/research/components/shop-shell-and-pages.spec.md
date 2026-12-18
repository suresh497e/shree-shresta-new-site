## YOUR SCOPE: site shell + home/category + product + order success
Files you own (create): everything under src/components/layout/, src/components/shop/, plus src/app/(shop)/layout.tsx, src/app/(shop)/page.tsx, src/app/(shop)/category/[categorySlug]/page.tsx, src/app/(shop)/product/[productId]/page.tsx, src/app/order-success/page.tsx, src/app/not-found.tsx. Also delete src/app/page.tsx (the create-next-app placeholder) since (shop)/page.tsx replaces it.
Port these ranges of app.pretty.js:
1. 7168-7425 `Sc` → Header (logo, promo ticker from storeConfig.banner, nav, Track Order → /account, cart toggle with ₹total + badge, mobile menu, welcome popup overlay with Escape handling).
2. 7426-7498 `Cc` → Footer.
3. 10042-10146 `vl` → AboutDrawer({isOpen,onClose}); 10147-10364 `yl` → ContactDrawer({isOpen,onClose}).
4. 10365-10428 `bl` (shell/layout route: renders Header, Outlet, Footer, drawers, cart; port to src/app/(shop)/layout.tsx + a client component src/components/layout/store-shell.tsx), `xl`, `Sl`, `Cl` (Hero).
5. 10429-10641 `Tl`/`El` → ProductCard (memo), with the `wl` sizes constant if useful.
6. 10642-10701 `jl`,`Ml`,`Nl`,`Pl`,`Fl`,`Il`,`Rl`,`zl`: SEO/title helpers + constants. In Next, put titles/descriptions in route `metadata` / `generateMetadata` (server) using the same strings (`kl` format: `${title} | PrasannaTa Natural Foods`; the root layout already has a title template `%s | PrasannaTa Natural Foods`, so pass the bare title). Keep any JSON-LD the original injects (render a `<script type="application/ld+json">`).
7. 10702-11001 `Bl` → Home (also used for /category/:categorySlug): search, category sidebar with counts and active state, filtering, grid, empty states, scroll-to-top. Category slug function: find it in this range (or nearby helpers) and reuse it for generateStaticParams of the category route.
8. 11002-11314 `Vl` → ProductPage. Server page: `generateStaticParams` over PRODUCTS ids, `generateMetadata` (product name + description, OG image = product image), and `params` is a Promise in Next 16 (await it); unknown id → `notFound()` unless the original renders its own not-found UI (then port that).
9. 11315-11818 `Hl` → OrderSuccessPage (has its own header markup at ~11326; outside the (shop) layout) at src/app/order-success/page.tsx.
All interactive components are client components ("use client"); route page files stay server components where possible (for metadata/static params) and render the client component.
