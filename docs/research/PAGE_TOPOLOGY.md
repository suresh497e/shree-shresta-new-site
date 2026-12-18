# prasannatafoods.com: page topology

Source: a Vite + React SPA (`/assets/index-DMVjS_4P.js`) using react-router, Firebase
(Firestore `published/catalog` and `published/store_config`, Auth phone OTP, Cloud Functions
`processOrder`, `quoteDelivery`, `myOrders`), Leaflet + OSM tiles, web3forms email, GTM/FB pixel.
The pretty-printed bundle used for porting lives in the session scratchpad (`site/app.pretty.js`).

## Routes (all cloned)

| Original route | Component in bundle | Next.js route | Notes |
|---|---|---|---|
| `/` | `Bl` (Home) | `src/app/(shop)/page.tsx` | Hero, search, category sidebar, product grid |
| `/category/:categorySlug` | `Bl` (same, filtered) | `src/app/(shop)/category/[categorySlug]/page.tsx` | 23 categories, static params |
| `/product/:productId` | `Vl` | `src/app/(shop)/product/[productId]/page.tsx` | 172 products, static params + metadata |
| `/account` | lazy `AccountPage` chunk | `src/app/(shop)/account/page.tsx` | "Track Order": phone OTP, then order list |
| `/account/orders/:orderId` | lazy `OrderTrackingPage` chunk | `src/app/(shop)/account/orders/[orderId]/page.tsx` | Status timeline |
| `/order-success` | `Hl` | `src/app/order-success/page.tsx` | Outside the shop shell (own header) |
| `/admin/*` | lazy `AdminApp` | not cloned | Store owner's back office, needs the real backend (out of scope) |

## Shell (`bl`, layout route)

Every shop route renders inside the shell: sticky `header.header` (logo, scrolling promo ticker
from `store_config.banner.text`, nav Home / About Us / Contact Us, "Track Order" button, cart
button with ₹ total and count badge, mobile hamburger with a dropdown), the page, `footer.site-footer`,
the cart / checkout drawer, About Us drawer, Contact Us drawer, welcome popup modal, OTP modal and
dispatch-notice modal.

## Home page sections (top to bottom)

1. `hero-section`: logo, h1 "Crafted by Nature, Delivered with Care.", subtitle
2. `search-container`: search input ("Search for pickles, snacks...")
3. `main-layout-columns`: `aside.category-sidebar-panel` (All + 23 categories with counts, sticky,
   scrollable) and the product grid of `product-card`s (variant rows with "+ ADD" / quantity steppers,
   inactive cards for out-of-stock)
4. Footer

## Data

- `src/data/catalog.json`: 172 products (149 active), copied from Firestore `published/catalog`
- `src/data/store-config.json`: banner, welcome popup, offers (none active), from `published/store_config`
- Images: `public/images/products/*` (172), `public/images/welcome-popup.jpeg`, logos in `public/`
