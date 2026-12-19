'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CATEGORIES, SIZES } from '@/data/products';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/lib/format';
import ShoeFit from '@/components/ShoeFit';
import styles from './screens.module.css';

export default function CatalogueGrid() {
  const {
    preferredSize,
    addToBag,
    wishlist,
    toggleWishlist,
    hydrated,
  } = useStore();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('featured');
  const [search, setSearch] = useState('');
  const [newOnly, setNewOnly] = useState(false);
  const [under8k, setUnder8k] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [cardSizes, setCardSizes] = useState({});
  const [selectedVariants, setSelectedVariants] = useState({});
  const [mediaViews, setMediaViews] = useState({});
  const [addedId, setAddedId] = useState(null);
  const touchRef = useRef(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError(false);
      try {
        const params = new URLSearchParams();
        if (category !== 'All') params.set('category', category);
        if (sort !== 'featured') params.set('sort', sort);
        if (search.trim()) params.set('q', search.trim());
        if (newOnly) params.set('newOnly', 'true');
        if (under8k) params.set('maxPrice', '8000');

        const res = await fetch(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Request failed');
        if (res.ok && active) {
          const data = await res.json();
          setProducts(data.products || []);
        }
      } catch (err) {
        if (err.name !== 'AbortError' && active) {
          setProducts([]);
          setError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(loadProducts, search ? 180 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [category, sort, search, newOnly, under8k, reloadKey]);

  const visibleProducts = useMemo(
    () =>
      wishlistOnly
        ? products.filter((product) => wishlist.includes(product.id))
        : products,
    [products, wishlistOnly, wishlist]
  );

  const resetFilters = () => {
    setCategory('All');
    setSort('featured');
    setSearch('');
    setNewOnly(false);
    setUnder8k(false);
    setWishlistOnly(false);
  };

  const setMediaView = (productId, view) => {
    setMediaViews((prev) => ({ ...prev, [productId]: view }));
  };

  const toggleMediaView = (productId) => {
    setMediaViews((prev) => ({
      ...prev,
      [productId]: prev[productId] === 'detail' ? 'side' : 'detail',
    }));
  };

  const handleTouchStart = (productId, event) => {
    const touch = event.touches?.[0];
    if (!touch) return;
    touchRef.current = { productId, x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (productId, event) => {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start || start.productId !== productId) return;
    const touch = event.changedTouches?.[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      toggleMediaView(productId);
    }
  };

  const handleCardAdd = (product, variant) => {
    const chosenSize = cardSizes[product.id] || preferredSize || 'UK 8';
    addToBag(variant.id, chosenSize, 1);
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((cur) => (cur === product.id ? null : cur));
    }, 1800);
  };

  return (
    <section id="catalogue" className={styles.pageWrap} aria-labelledby="catalogue-heading">
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="catalogue-heading" className={styles.pageTitle}>
            Shop Aero Drift Lineup
          </h2>
          <p className={styles.pageSub}>
            12 sneaker models · Pick a colourway and UK size right on the card for 1-click bag add.
          </p>
        </div>
        <Link href="/bag" className={styles.btnSecondary}>
          Go to Bag →
        </Link>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className={`${styles.surfaceCard} ${styles.toolbar}`}>
        <div className={styles.toolbarTop}>
          <div className={styles.searchWrap}>
            <svg
              className={styles.searchIcon}
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              className={styles.searchInput}
              placeholder="Search model, colourway, or terrain..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search sneakers"
            />
          </div>

          <select
            className={styles.sortSelect}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort sneakers"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount-desc">Highest Discount %</option>
          </select>
        </div>

        <div className={styles.filterRow} role="group" aria-label="Filter sneakers">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={styles.chip}
              data-active={category === cat}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            className={`${styles.chip} ${styles.chipAccent}`}
            data-active={newOnly}
            onClick={() => setNewOnly((v) => !v)}
          >
            New Drops
          </button>
          <button
            type="button"
            className={styles.chip}
            data-active={under8k}
            aria-pressed={under8k}
            onClick={() => setUnder8k((v) => !v)}
          >
            Under ₹8,000
          </button>
          <button
            type="button"
            className={styles.chip}
            data-active={wishlistOnly}
            aria-pressed={wishlistOnly}
            onClick={() => setWishlistOnly((v) => !v)}
          >
            ♥ Wishlist{wishlist.length > 0 ? ` (${wishlist.length})` : ''}
          </button>
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading ? (
        <div className={styles.productGrid} aria-busy="true" aria-label="Loading sneakers">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className={`${styles.surfaceCard} ${styles.skeletonCard}`}>
              <div className={styles.skelBlock} style={{ height: 200 }} />
              <div className={styles.skelBlock} style={{ height: 18, width: '45%' }} />
              <div className={styles.skelBlock} style={{ height: 24, width: '75%' }} />
              <div className={styles.skelBlock} style={{ height: 38 }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className={`${styles.surfaceCard} ${styles.emptyState}`} role="alert">
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: 'var(--q-slate)' }}>
            Couldn’t load the lineup
          </h3>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--q-slate)', opacity: 0.75 }}>
            Check your connection and try loading the sneakers again.
          </p>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Try again
          </button>
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className={`${styles.surfaceCard} ${styles.emptyState}`}>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: 'var(--q-slate)' }}>
            {wishlistOnly && wishlist.length === 0
              ? 'Your wishlist is empty'
              : wishlistOnly
              ? 'No wishlisted sneakers match those filters'
              : 'No sneakers match those filters'}
          </h3>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--q-slate)', opacity: 0.75 }}>
            {wishlistOnly && wishlist.length === 0
              ? 'Tap the heart on any sneaker to save it here.'
              : 'Try clearing your search or switching back to All categories.'}
          </p>
          <button type="button" className={styles.btnPrimary} onClick={resetFilters}>
            Reset all filters
          </button>
        </div>
      ) : (
        <div className={styles.productGrid}>
          {visibleProducts.map((product) => {
            const colourways = product.colourways || [];
            const selectedVariantId = selectedVariants[product.id];
            const variant =
              colourways.find((cw) => cw.id === selectedVariantId) || colourways[0] || product;
            const activeSize = cardSizes[product.id] || preferredSize || 'UK 8';
            const wished = hydrated && wishlist.includes(product.id);
            const justAdded = addedId === product.id;
            const view = mediaViews[product.id] || 'side';

            return (
              <article key={product.id} className={`${styles.surfaceCard} ${styles.productCard}`}>
                <div
                  className={styles.cardMedia}
                  onTouchStart={(e) => handleTouchStart(product.id, e)}
                  onTouchEnd={(e) => handleTouchEnd(product.id, e)}
                >
                  <div className={styles.cardBadges}>
                    {product.isNew && <span className={styles.badgeNew}>NEW</span>}
                    <span className={styles.badgeCat}>{product.category}</span>
                  </div>

                  <button
                    type="button"
                    className={styles.wishBtn}
                    data-active={wished}
                    aria-pressed={wished}
                    aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                    onClick={() => toggleWishlist(product.id)}
                  >
                    {wished ? '♥' : '♡'}
                  </button>

                  <div className={styles.cardMediaShoe} data-view={view}>
                    <ShoeFit product={variant} width={420} />
                  </div>

                  <div
                    className={styles.mediaDots}
                    role="group"
                    aria-label={`Image views for ${product.name}`}
                  >
                    <button
                      type="button"
                      className={styles.mediaDot}
                      data-active={view === 'side'}
                      aria-label={`${product.name} full view`}
                      aria-pressed={view === 'side'}
                      onClick={() => setMediaView(product.id, 'side')}
                    />
                    <button
                      type="button"
                      className={styles.mediaDot}
                      data-active={view === 'detail'}
                      aria-label={`${product.name} close-up view`}
                      aria-pressed={view === 'detail'}
                      onClick={() => setMediaView(product.id, 'detail')}
                    />
                  </div>
                </div>

                <div className={styles.cardBody}>
                  <div className={styles.cardTopMeta}>
                    <span>
                      {product.brand} · #{variant.number} {variant.colourway}
                    </span>
                    <span>★ {product.rating}</span>
                  </div>

                  <h3 className={styles.cardTitle}>{product.name}</h3>
                  <p className={styles.cardTagline}>{variant.tagline || product.tagline}</p>

                  {colourways.length > 1 && (
                    <div
                      className={styles.colourwayRow}
                      role="group"
                      aria-label={`Colourways for ${product.name}`}
                    >
                      {colourways.map((cw) => (
                        <button
                          key={cw.id}
                          type="button"
                          className={styles.colourwayBtn}
                          data-active={cw.id === variant.id}
                          aria-pressed={cw.id === variant.id}
                          aria-label={`${cw.colourway} colourway`}
                          onClick={() => {
                            setSelectedVariants((prev) => ({
                              ...prev,
                              [product.id]: cw.id,
                            }));
                            setMediaView(product.id, 'side');
                          }}
                        >
                          {cw.colourway}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className={styles.priceRow}>
                    <span className={styles.priceNow}>{formatINR(variant.price)}</span>
                    <span className={styles.priceMrp}>{formatINR(variant.mrp)}</span>
                    <span className={styles.priceDisc}>{variant.discountPct}% OFF</span>
                  </div>

                  <div className={styles.sizePills} role="group" aria-label={`UK sizes for ${product.name}`}>
                    {SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={styles.sizePillBtn}
                        data-active={activeSize === sz}
                        onClick={() =>
                          setCardSizes((prev) => ({ ...prev, [product.id]: sz }))
                        }
                      >
                        {sz.replace('UK ', '')}
                      </button>
                    ))}
                  </div>

                  <div className={styles.cardActions}>
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      style={{ flex: 1 }}
                      onClick={() => handleCardAdd(product, variant)}
                    >
                      {justAdded ? `Added (${activeSize}) ✓` : `Add · ${activeSize}`}
                    </button>
                    {justAdded && (
                      <Link href="/bag" className={styles.btnSecondary}>
                        Bag →
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
