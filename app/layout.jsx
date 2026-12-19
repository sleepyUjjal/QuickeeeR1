import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Aero Drift — Sneakers | Quickeee',
  description:
    'Aero Drift running sneaker colourway selector and e-commerce shopping flow.',
};

export const viewport = {
  themeColor: '#4079FF',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        {/* Global SVG symbol definitions for hexagon badges */}
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
        >
          <defs>
            <symbol id="hexS" viewBox="0 0 100 112">
              <path
                d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
                fill="#fff"
                stroke="var(--hexS)"
                strokeWidth="8"
                strokeLinejoin="round"
              />
            </symbol>
          </defs>
        </svg>

        <StoreProvider>
          <Header />
          <main id="main-content" className="app-main" tabIndex={-1}>
            {children}
          </main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
