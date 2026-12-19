'use client';

import Link from 'next/link';
import { PRODUCTS, VARIANTS, SIZES } from '@/data/products';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/lib/format';
import { FREE_DELIVERY_THRESHOLD } from '@/lib/pricing';
import ShoeFit from '@/components/ShoeFit';
import styles from '@/components/screens/screens.module.css';

export default function BagPage() {
  const {
    hydrated,
    bag,
    summary,
    lastRemoved,
    appliedCoupon,
    updateQty,
    changeVariant,
    removeFromBag,
    undoRemove,
    moveToWishlist,
    removeCoupon,
  } = useStore();

  const productsById = new Map(VARIANTS.map((p) => [p.id, p]));
  const bagRows = bag
    .map((item) => {
      const product = productsById.get(item.productId);
      return product ? { ...item, product } : null;
    })
    .filter(Boolean);

  const deliveryPct = Math.min(
    100,
    Math.round((summary.subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  return (
    <div className={styles.pageWrap}>
      <div className={styles.sectionHeader}>
        <div>
          <h1 className={styles.pageTitle}>Your Bag</h1>
          <p className={styles.pageSub}>
            {hydrated
              ? `${summary.itemCount} ${summary.itemCount === 1 ? 'pair' : 'pairs'} ready for checkout`
              : 'Loading your bag...'}
          </p>
        </div>
        <Link href="/catalogue" className={styles.btnSecondary}>
          ← Continue Shopping
        </Link>
      </div>

      {!hydrated ? (
        <div className={styles.surfaceCard} style={{ padding: 32, textAlign: 'center' }}>
          <p style={{ margin: 0, fontWeight: 700, color: 'var(--q-slate)' }}>
            Loading bag...
          </p>
        </div>
      ) : bagRows.length === 0 ? (
        <div className={`${styles.surfaceCard} ${styles.emptyState}`}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: '#f4f5f8',
              display: 'grid',
              placeItems: 'center',
              fontSize: 28,
            }}
            aria-hidden="true"
          >
            👟
          </div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--q-slate)' }}>
            Your bag is empty
          </h2>
          <p style={{ margin: 0, fontSize: 15, color: 'var(--q-slate)', opacity: 0.75 }}>
            Explore our 12 Aero Drift models, pick a colourway and UK size to get started.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
            <Link href="/catalogue" className={styles.btnPrimary}>
              Browse Sneakers
            </Link>
            <Link href="/" className={styles.btnSecondary}>
              Back to Hero
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.twoCol}>
          <div>
            {/* Free Delivery Banner */}
            <div className={`${styles.surfaceCard} ${styles.deliveryBanner}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--q-slate)' }}>
                  {summary.amountForFreeDelivery === 0
                    ? '✓ You unlocked FREE delivery!'
                    : `Add ${formatINR(summary.amountForFreeDelivery)} more for free delivery`}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--q-blue)' }}>
                  {formatINR(summary.subtotal)} / {formatINR(FREE_DELIVERY_THRESHOLD)}
                </span>
              </div>
              <div className={styles.deliveryTrack}>
                <div className={styles.deliveryFill} style={{ width: `${deliveryPct}%` }} />
              </div>
            </div>

            {/* Bag Items */}
            <div className={styles.bagList}>
              {bagRows.map(({ product, size, qty }) => (
                <article
                  key={`${product.id}-${size}`}
                  className={`${styles.surfaceCard} ${styles.bagItem}`}
                >
                  <div className={styles.bagThumb}>
                    <div className={styles.bagThumbShoe}>
                      <ShoeFit product={product} width={420} />
                    </div>
                  </div>

                  <div>
                    <div className={styles.bagItemTop}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--q-mist)' }}>
                          {product.brand} · {product.category}
                        </div>
                        <h2 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 800, color: 'var(--q-slate)' }}>
                          {product.name}
                        </h2>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--q-mist)' }}>
                          {product.productName || product.name} · {product.colourway}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--q-slate)' }}>
                          {formatINR(product.price * qty)}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--q-mist)', textDecoration: 'line-through' }}>
                          {formatINR(product.mrp * qty)}
                        </div>
                      </div>
                    </div>

                    {/* Inline Variant Editors */}
                    <div className={styles.bagVariantRow}>
                      <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--q-slate)' }}>
                        Colour:{' '}
                        <select
                          className={styles.inlineSelect}
                          value={product.id}
                          aria-label={`Colourway for ${product.name}`}
                          onChange={(e) =>
                            changeVariant(product.id, size, e.target.value, size)
                          }
                        >
                          {PRODUCTS.map((group) => (
                            <optgroup key={group.id} label={group.name}>
                              {group.colourways.map((variant) => (
                                <option key={variant.id} value={variant.id}>
                                  {variant.colourway} · {variant.name}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </label>

                      <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--q-slate)' }}>
                        Size:{' '}
                        <select
                          className={styles.inlineSelect}
                          value={size}
                          aria-label={`Size for ${product.name}`}
                          onChange={(e) =>
                            changeVariant(product.id, size, product.id, e.target.value)
                          }
                        >
                          {SIZES.map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {/* Quantity Stepper & Actions */}
                    <div className={styles.bagItemBottom}>
                      <div className={styles.qtyStepper} role="group" aria-label={`Quantity for ${product.name}`}>
                        <button
                          type="button"
                          className={styles.qtyBtn}
                          aria-label="Decrease quantity"
                          onClick={() => updateQty(product.id, size, -1)}
                        >
                          −
                        </button>
                        <span className={styles.qtyVal}>{qty}</span>
                        <button
                          type="button"
                          className={styles.qtyBtn}
                          aria-label="Increase quantity"
                          onClick={() => updateQty(product.id, size, 1)}
                        >
                          +
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <button
                          type="button"
                          className={styles.btnSecondary}
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          onClick={() => moveToWishlist(product.id, size)}
                        >
                          Move to Wishlist
                        </button>
                        <button
                          type="button"
                          className={styles.btnDangerLink}
                          onClick={() => removeFromBag(product.id, size)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Right Summary Column */}
          <div>
            {/* Coupons Card */}
            <div className={`${styles.surfaceCard} ${styles.couponBox}`}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--q-blue)', textTransform: 'uppercase' }}>
                  Coupons & Offers
                </div>
                {summary.appliedCoupon ? (
                  <div style={{ marginTop: 4, fontSize: 14, fontWeight: 800, color: 'var(--q-slate)' }}>
                    <span style={{ color: 'var(--q-rose)' }}>{summary.appliedCoupon.code}</span> applied · Saving{' '}
                    {formatINR(summary.couponDiscount)}
                  </div>
                ) : (
                  <div style={{ marginTop: 4, fontSize: 14, fontWeight: 600, color: 'var(--q-slate)' }}>
                    {appliedCoupon
                      ? `Minimum order ${formatINR(appliedCoupon.minOrder)} not met`
                      : 'Apply a promo code to save more'}
                  </div>
                )}
              </div>

              {summary.appliedCoupon ? (
                <button type="button" className={styles.btnDangerLink} onClick={removeCoupon}>
                  Remove
                </button>
              ) : (
                <Link href="/coupons" className={styles.btnSecondary}>
                  View Coupons →
                </Link>
              )}
            </div>

            {/* Price Breakdown */}
            <div className={`${styles.surfaceCard} ${styles.stickySummary}`}>
              <h2 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 900, color: 'var(--q-slate)' }}>
                Price Breakdown
              </h2>

              <div className={styles.summaryRow}>
                <span>Total MRP</span>
                <span>{formatINR(summary.totalMrp)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Product Discount</span>
                <span style={{ color: 'var(--q-blue)' }}>−{formatINR(summary.productDiscount)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Coupon Discount</span>
                <span style={{ color: summary.couponDiscount > 0 ? 'var(--q-rose)' : 'var(--q-mist)' }}>
                  {summary.couponDiscount > 0 ? `−${formatINR(summary.couponDiscount)}` : '₹0'}
                </span>
              </div>
              <div className={styles.summaryRow}>
                <span>Delivery Fee</span>
                <span style={{ color: summary.deliveryFee === 0 ? 'var(--q-blue)' : 'var(--q-slate)' }}>
                  {summary.deliveryFee === 0 ? 'FREE' : formatINR(summary.deliveryFee)}
                </span>
              </div>

              <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                <span>Amount Payable</span>
                <span>{formatINR(summary.amountPayable)}</span>
              </div>

              {summary.totalSavings > 0 && (
                <div className={styles.savingsHighlight}>
                  You&apos;re saving {formatINR(summary.totalSavings)} on this order!
                </div>
              )}

              <Link
                href="/checkout"
                className={styles.btnPrimary}
                style={{ width: '100%' }}
              >
                Proceed to Checkout · {formatINR(summary.amountPayable)} →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Undo Remove Toast */}
      {lastRemoved && (
        <div className={styles.toastBar} role="status" aria-live="polite">
          <span>Removed item from bag</span>
          <button type="button" className={styles.toastAction} onClick={undoRemove}>
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
