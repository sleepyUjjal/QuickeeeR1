'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import HexBadge from './HexBadge';
import ShoeFit from './ShoeFit';

export default function Header() {
  const pathname = usePathname();
  const { activeProduct, summary, wishlist, hydrated } = useStore();
  const itemCount = hydrated ? summary.itemCount : 0;
  const wishCount = hydrated ? wishlist.length : 0;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand-cluster" aria-label="Quickeee Aero Drift Home">
          <HexBadge className="hdr-hex">
            <div style={{ width: '64%', transform: 'translateY(1px)' }}>
              <ShoeFit product={activeProduct} width={420} />
            </div>
          </HexBadge>
          <div className="brand-meta">
            <span className="brand-name">
              Quickeee<span className="brand-dot">.</span>
            </span>
            <span className="brand-pts">Member points · 2,230</span>
          </div>
          <span className="gold-pill">GOLD</span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <Link
            href="/"
            className={`nav-link ${pathname === '/' ? 'is-active' : ''}`}
            aria-current={pathname === '/' ? 'page' : undefined}
          >
            Shop
          </Link>
          <Link
            href="/coupons"
            className={`nav-link ${pathname === '/coupons' ? 'is-active' : ''}`}
            aria-current={pathname === '/coupons' ? 'page' : undefined}
          >
            Coupons
          </Link>
          <Link
            href="/catalogue"
            className={`nav-link nav-hide-sm ${pathname === '/catalogue' ? 'is-active' : ''}`}
            aria-current={pathname === '/catalogue' ? 'page' : undefined}
          >
            Catalogue
            {wishCount > 0 && (
              <span className="nav-mini-pill" title={`${wishCount} in wishlist`}>
                ♥ {wishCount}
              </span>
            )}
          </Link>
          <Link
            href="/profile"
            className={`nav-link ${pathname === '/profile' ? 'is-active' : ''}`}
            aria-label="Profile"
            aria-current={pathname === '/profile' ? 'page' : undefined}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span className="nav-profile-text">Profile</span>
          </Link>
          <Link
            href="/bag"
            className={`nav-bag-btn ${pathname === '/bag' ? 'is-active' : ''}`}
            aria-label={`Shopping bag with ${itemCount} items`}
            aria-current={pathname === '/bag' ? 'page' : undefined}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span>Bag</span>
            <span className="bag-count-badge" data-empty={itemCount === 0}>
              {itemCount}
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
