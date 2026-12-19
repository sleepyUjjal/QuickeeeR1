# Quickeee R1 — Aero Drift Sneakers

A mocked end-to-end sneaker shopping flow built with Next.js (App Router) and React. Browse 12 Aero Drift colourways, manage a bag, apply coupons, check out with multiple payment methods, review orders in a profile, and download a PDF receipt — all without a real payment gateway.

## Screens

| Route | Description |
| --- | --- |
| `/` | Interactive Aero Drift hero selector and quick add-to-bag flow |
| `/catalogue` | Searchable, filterable product grid with colourway/size quick picks |
| `/bag` | Bag editor with variant changes, quantity controls, undo remove, and price breakdown |
| `/coupons` | Coupon listing, manual code validation, and copy-to-clipboard |
| `/checkout` | Saved addresses, delivery slots, mocked payment methods, sticky summary |
| `/success` | Order confirmation / payment-failure state and PDF receipt download |
| `/profile` | Previous orders, delivery address management, and masked saved cards |

## Features

- **Mocked checkout only** — no real gateway, card numbers, or CVVs are stored or sent. Saved cards keep only brand, last 4 digits, holder name, and expiry.
- **Payment methods**
  - UPI apps (Google Pay, PhonePe, Paytm) and validated UPI ID entry
  - Card form with 4-digit grouping, MM/YY expiry, CVV, name, and Visa/Mastercard/RuPay detection
  - Net banking quick picks plus full bank list
  - Cash on Delivery for orders under ₹5,000
  - Pay button shows the exact payable amount and stays disabled until the selected method is valid
  - Processing state with double-submit protection
- **Checkout extras** — delivery address switcher/add form, delivery slot picker with surcharges, remembered last-used payment method, masked saved cards, and a mobile order-summary sheet.
- **Profile** — order history (localStorage, last 20 orders), address add/edit/delete/default, and card add/edit/remove.
- **Persistence** — bag, wishlist, applied coupon, addresses, saved cards, last payment method, and preferred size are stored in a signed HttpOnly cookie via `/api/store`.
- **Accessibility** — skip-to-content link, visible `:focus-visible` outlines, `aria-current` navigation states, labelled form fields, status live regions, keyboard-operable payment/profile tabs (arrow keys, Home/End), Escape to close the mobile summary sheet, reduced-motion support, and larger touch targets.
- **Responsive** — audited from 360px mobile through tablet to 1440px desktop; the footer adds clearance on `/checkout` so it never sits behind the sticky mobile pay bar.

## Tech Stack

- Next.js 15 (App Router) and React 19
- Plain CSS Modules + global design tokens (no CSS framework)
- `jspdf` for client-side receipt PDF generation
- Next.js Route Handlers for mocked APIs

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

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
- Coupon codes include `DRIFT200`, `RUN15`, `FIRST500`, `AERO20`, and `MARATHON1000`. `WINTER10` is intentionally expired for validation testing.

## API Routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/products` | GET | Filtered/sorted product catalogue |
| `/api/coupons` | GET | Coupon list |
| `/api/coupons/validate` | POST | Validate a coupon against the bag subtotal |
| `/api/orders` | POST | Mock order/payment processing |
| `/api/store` | GET / PUT | Read/write signed store cookie state |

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
data/                 Product, coupon, and theme data
lib/                  Formatting, pricing, delivery slots, PDF receipt, session cookie
```

## Notes

- Order history is stored locally in the browser (`quickeee_orders_v1`) because it is mock data. Clearing site data resets it.
- Set `SESSION_SECRET` in the environment to replace the development cookie-signing fallback in production.
- Receipt PDFs are generated client-side and are marked as demo receipts, not valid tax invoices.

---

Made with ❤️ by Ujjaldeep
