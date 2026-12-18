# prasannatafoods.com: behaviors

Taken from the live site (Chrome, 1440px-class desktop viewport) and from reading the bundle.

## Global
- **Font:** Outfit (variable 100-900), self-hosted on the original; `next/font/google` Outfit here.
- **Palette:** `--primary #4a9055`, `--primary-dark #2d6e40`, `--primary-light #e8f5ec`,
  `--text-dark #1a2e1c`, `--text-muted #5a7260`, `--bg #fdf9f0`, `--border #ddebd5`, radius 0.75rem.
- **Scrolling:** native, no smooth-scroll library. "Home" and logo call `window.scrollTo({top:0, behavior:'smooth'})`.
- **Header:** `position: sticky; top: 0`, blurred translucent cream background, no change on scroll.
- **Promo ticker:** CSS marquee (`.promo-ticker-text` keyframe animation) over the banner text split on newlines, 4rem gaps.

## Welcome popup (time / interaction-driven)
- Shown once per browser session (`sessionStorage.welcomePopupSeen`), only after the image decodes.
- Trigger: first scroll / keydown → immediately; pointerdown/touchstart → 600ms later (or on click); otherwise after 6s.
- Fixed full-screen overlay rgba(0,0,0,.7) + blur(5px), z 99999; image max 600px wide, 85vh tall, radius 12px;
  white round close button top-right (-15px). Click outside or Escape closes it.

## Drawers (click-driven)
- **Contact Us**: right-side drawer: "Our Store" (address + Open Google Maps link), "Call Us" (+91 63038 87822),
  "WhatsApp" (Chat on WhatsApp button). Dim backdrop, X button.
- **About Us**: right-side drawer with the brand story.
- **Cart**: right-side drawer, step 1 = cart lines (variant select, steppers, remove, savings, delivery slab table),
  step 2 = checkout form (name, phone, address, delivery-pin picker with Leaflet map + place search + GPS, notes),
  delivery quote rows, Place Order. Before placing, a "Before you place your order" dispatch notice modal
  (1-15h preparation time), then the order goes via WhatsApp (mobile) or email (desktop) and you land on `/order-success`.

## Cart
- Persisted in `localStorage.prassanaTaCartV2` as `{productId, variantLabel, quantity}`; max 99 per line.
- "+ ADD" on a variant row adds 1 and opens the drawer; the row then shows a −/qty/+ stepper.
- Header cart button shows `₹total` and a count badge when non-empty.
- Out-of-stock (`isActive:false`) products render as inactive cards and can't be added.

## Search / categories
- Search filters the grid live by name/category/description. The category sidebar navigates to
  `/category/<slug>` (and highlights the active one); "All" goes to `/`.
- Mobile (≤768px): sidebar becomes a horizontal chip/scroll strip; header shows the hamburger menu.

## Responsive
- Desktop 1440: sidebar (≈280px) + 2-column product grid inside a 1200px container.
- Tablet 768: header nav collapses into the hamburger; grid 2 columns.
- Mobile 390: single column cards; categories horizontal.
(Exact breakpoints come straight from the ported CSS: `@media (max-width: 768px)`, `699px`, `1023px`, etc.)

## Hover states (measured live at 1440px, clone matches)
| Element | Change on hover | Transition |
|---|---|---|
| `.nav-link` | text `#5a7260` → `#2d6e40`, background `#f0f0f0` → `#e8f5ec` | all 0.2s ease |
| `.account-toggle` | border `#ddebd5` → `#4a9055` | none |
| `.cart-toggle` | background `#4a9055` → `#2d6e40`, scale 1.04 | all 0.2s, transform 0.1s |
| `.category-menu-item` | text → `#2d6e40`, background → `#e8f5ec`, moves 4px right | all 0.2s cubic-bezier(.4,0,.2,1) |
| `.product-card` | moves up 8px, scale 1.01, larger green shadow | all 0.4s cubic-bezier(.4,0,.2,1) |
| `.card-variant-add-btn` | background white → `#e8f5ec` | all 0.15s ease |
| `.contact-card` | moves up 4px, gains shadow | 0.2s ease |
| `.contact-link-btn` | background → `#2d6e40` (WhatsApp: `#25d366` → `#128c7e`), scale 1.04 | background 0.2s, transform 0.1s |
| `.footer-link` | text `#5a7260` → `#4a9055` | color 0.2s ease |
| `.scroll-top-btn` | background → `#2d6e40`, moves up 2px, scale 1.08 | 0.3s / 0.2s ease |
| `.product-page-add-btn` | background white → `#e8f5ec` | all 0.2s ease |
| `.product-page-back-btn` | background → white, border → `#1a2e1c` | all 0.2s ease |
| `.breadcrumb-link` | underline | none |
| `.btn-checkout` | background `#25d366` → `#128c7e` | background-color 0.2s ease |

## Scroll behavior (measured live, clone matches)
- Header stays at the top and does not change.
- Category sidebar is sticky and stops 140px from the top.
- Back-to-top button fades in after 400px of scrolling.

## Known quirk kept from the original
- On phones the header (z-index 100) covers the category drawer's close button (z-index 99). Tapping outside closes the drawer.
