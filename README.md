# Quickeee R1 — Aero Drift Sneakers

A mocked end-to-end sneaker shopping flow built with Next.js (App Router) and React. Browse 12 Aero Drift models across 34 colourways, manage a bag, apply coupons, check out with multiple payment methods, review orders in a profile, and download a PDF receipt — all without a real payment gateway.

## Screens

| Route | Description |
| --- | --- |
| `/` | Autoplaying hero selector with keyboard navigation, wishlist, size picker, and add-to-bag |
| `/catalogue` | Search, category/sort/new/price/wishlist filters, image views, and colourway/size quick picks |
| `/bag` | Bag editor with variant changes, quantity controls, free-delivery progress, coupon link, undo remove, and price breakdown |
| `/coupons` | Coupon listing, manual code validation, and copy-to-clipboard |
| `/checkout` | Saved addresses, delivery slots, mocked payment methods, sticky summary, and mobile summary sheet |
| `/success` | Order confirmation / payment-failure state and PDF receipt download |
| `/profile` | Previous orders, delivery address management, and masked saved cards |

## Features

- **Mocked checkout only** — no real gateway, card numbers, or CVVs are stored or sent. Saved cards keep only brand, last 4 digits, holder name, and expiry.
- **Hero** — all 34 colourways, autoplay with reduced-motion support, left/right arrow navigation, preferred-size picker, wishlist toggle, add-to-bag, and keyboard shortcuts (`←`/`→`, `B` to add, `Y` to wishlist when not typing in a field).
- **Catalogue** — search, category filters, sort by featured/price/discount, new-arrival and under-₹8,000 filters, wishlist-only view, side/detail image toggle, touch swipe, and per-card colourway/size quick picks.
- **Bag** — quantity and variant edits, remove with undo, free-delivery progress, applied-coupon summary, and product/coupon/delivery breakdown.
- **Delivery & pricing** — Standard (3–5 days), Fast (tomorrow, +₹49), and Express (within 2 hours, +₹99); free delivery at ₹5,000+, otherwise ₹49; totals are recalculated on the server at order time.
- **Payment methods**
  - UPI apps (Google Pay, PhonePe, Paytm) and validated UPI ID entry
  - Card form with 4-digit grouping, MM/YY expiry, CVV, name, and Visa/Mastercard/RuPay detection
  - Net banking quick picks plus full bank list
  - Cash on Delivery for orders under ₹5,000
  - Pay button shows the exact payable amount and stays disabled until the selected method is valid
  - Processing state with double-submit protection
- **Checkout extras** — delivery address switcher/add form, delivery slot picker with surcharges, remembered last-used payment method, masked saved cards, and a mobile order-summary sheet.
- **Profile** — order history (localStorage, last 20 orders), address add/edit/delete/default, and card add/edit/remove.
- **Persistence** — bag, wishlist, applied coupon, addresses, saved cards, last payment method, preferred size, and last-used card are stored for 30 days in a signed HttpOnly cookie via `/api/store` (up to 24 bag items, 24 wishlist items, 5 addresses, and 6 saved cards).
- **Accessibility** — skip-to-content link, visible `:focus-visible` outlines, `aria-current` navigation states, labelled form fields, status live regions, keyboard-operable hero controls and payment/profile tabs (arrow keys, Home/End), Escape to close the mobile summary sheet, reduced-motion support, and larger touch targets.
- **Responsive** — audited from 360px mobile through tablet to 1440px desktop; the footer adds clearance on `/checkout` so it never sits behind the sticky mobile pay bar.

## Tech Stack

- Next.js 15 (App Router) and React 19
- Plain CSS Modules + global design tokens (no CSS framework)
- `jspdf` for client-side receipt PDF generation
- Next.js Route Handlers for mocked APIs

## Getting Started

### Prerequisites

- Node.js 18.18 or newer
- npm

### Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `SESSION_SECRET` | No, but recommended in production | HMAC secret used to sign the store cookie. A development fallback is used when unset. |

### Scripts

```bash
npm run dev     # Start development server
npm run build   # Production build
npm run start   # Start production server
npm run lint    # Run ESLint
```

## Mock Payment Test Cases

- Use UPI ID `fail@upi` to trigger a declined payment and retry flow.
- Card numbers: use any 15–16 digit test number (e.g. `4111 1111 1111 1111` for Visa, `5555 5555 5555 4444` for Mastercard, `6521 0000 0000 0000` for RuPay).
- Cash on Delivery is disabled when the payable amount is ₹5,000 or more.
- Delivery is free at ₹5,000+; otherwise ₹49 is added. Fast delivery adds ₹49 and Express adds ₹99.
- Coupon codes include `DRIFT200`, `RUN15`, `FIRST500`, `AERO20`, and `MARATHON1000`. `WINTER10` is intentionally expired for validation testing.

## API Routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/products` | GET | Filtered/sorted product catalogue |
| `/api/coupons` | GET | Coupon list |
| `/api/coupons/validate` | POST | Validate a coupon against the bag subtotal |
| `/api/orders` | POST | Mock order/payment processing |
| `/api/store` | GET / PUT | Read/write signed store cookie state |

`/api/products` accepts `q`, `category`, `sort` (`featured`, `price-asc`, `price-desc`, `discount-desc`), `newOnly=true`, and `maxPrice`. `/api/coupons/validate` expects `{ code, subtotal }`. `/api/orders` accepts `items`, `address`, `paymentMethod`, `paymentDetails`, `couponCode`, `deliverySlot`, and `deliverySlotId`, then recalculates the payable total server-side; `fail@upi` returns a `402` payment failure.

## Project Structure

```text
app/
  api/                Mock API route handlers
  bag/                Bag screen
  catalogue/          Catalogue listing
  checkout/           Checkout & payment
  coupons/            Coupons screen
  profile/            Profile, orders, addresses, saved cards
  success/            Order result & receipt
  globals.css         Global tokens, header, footer, a11y utilities
components/
  Header.jsx, Footer.jsx, ShoeFit.jsx, HexBadge.jsx
  hero/               Hero selector and stage
  screens/            CatalogueGrid + shared screen CSS module
context/
  StoreContext.jsx    Client state and persistence
data/                 products.js, coupons.js, themes.js
lib/                  format.js, pricing.js, deliverySlots.js, imageFit.js, receiptPdf.js, session.js
```

## Notes

- This is a frontend-only demo: there is no authentication, database, or server-side account storage. The header's member points and GOLD badge are static demo chrome.
- Order history is stored locally in the browser (`quickeee_orders_v1`, last 20 orders) because it is mock data. Clearing site data resets it.
- Shoe artwork is loaded from remote CloudFront images and proxied through `images.higgs.ai`, so an internet connection is needed for product images.
- Set `SESSION_SECRET` in the environment to replace the development cookie-signing fallback in production.
- Receipt PDFs are generated client-side and are marked as demo receipts, not valid tax invoices.

---

Made with ❤️ by Ujjaldeep
