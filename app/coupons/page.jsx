'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/lib/format';
import { evaluateCoupon, findBestCoupon } from '@/lib/pricing';
import styles from '@/components/screens/screens.module.css';

export default function CouponsPage() {
  const router = useRouter();
  const { summary, appliedCouponCode, applyCoupon, removeCoupon, hydrated } = useStore();

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [manualCode, setManualCode] = useState('');
  const [manualError, setManualError] = useState('');
  const [validating, setValidating] = useState(false);
  const [expandedTerms, setExpandedTerms] = useState({});
  const [copiedCode, setCopiedCode] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/api/coupons')
      .then((res) => res.json())
      .then((data) => {
        if (active) setCoupons(data.coupons || []);
      })
      .catch(() => {
        if (active) setCoupons([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const subtotal = hydrated ? summary.subtotal : 0;

  const { available, unavailable, bestCode } = useMemo(() => {
    const avail = [];
    const unavail = [];
    for (const coupon of coupons) {
      const evalRes = evaluateCoupon(coupon, subtotal);
      if (evalRes.eligible) {
        avail.push({ coupon, discount: evalRes.discount });
      } else {
        unavail.push({ coupon, reason: evalRes.reason });
      }
    }
    const best = findBestCoupon(coupons, subtotal);
    return {
      available: avail,
      unavailable: unavail,
      bestCode: best?.coupon?.code || null,
    };
  }, [coupons, subtotal]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setManualError('');
    setValidating(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: manualCode, subtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setManualError(data.error || 'Invalid coupon code.');
        return;
      }
      applyCoupon(data.coupon.code);
      router.push('/bag');
    } catch {
      setManualError('Could not validate coupon. Please try again.');
    } finally {
      setValidating(false);
    }
  };

  const handleApplyCard = (code) => {
    applyCoupon(code);
    router.push('/bag');
  };

  const handleCopy = async (code) => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const field = document.createElement('textarea');
        field.value = code;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand('copy');
        document.body.removeChild(field);
      } catch {
        copied = false;
      }
    }
    if (!copied) return;
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((c) => (c === code ? null : c)), 1500);
  };

  const toggleTerms = (code) => {
    setExpandedTerms((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  return (
    <div className={styles.pageWrap}>
      <div className={styles.sectionHeader}>
        <div>
          <h1 className={styles.pageTitle}>Coupons & Offers</h1>
          <p className={styles.pageSub}>
            Bag subtotal: <strong>{formatINR(subtotal)}</strong> · One coupon per order
          </p>
        </div>
        <Link href="/bag" className={styles.btnSecondary}>
          ← Back to Bag
        </Link>
      </div>

      {/* Manual Code Entry */}
      <div className={`${styles.surfaceCard} ${styles.couponEntryCard}`}>
        <form className={styles.couponForm} onSubmit={handleManualSubmit} noValidate>
          <input
            type="text"
            className={styles.couponInput}
            placeholder="Enter coupon code (e.g. RUN15, FIRST500)"
            value={manualCode}
            onChange={(e) => {
              setManualCode(e.target.value);
              if (manualError) setManualError('');
            }}
            aria-label="Enter coupon code"
          />
          <button type="submit" className={styles.btnPrimary} disabled={validating}>
            {validating ? 'Checking...' : 'Apply Code'}
          </button>
        </form>
        {manualError && (
          <p className={styles.couponError} role="alert">
            {manualError}
          </p>
        )}
      </div>

      {loading ? (
        <div className={styles.couponGrid} aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={`${styles.surfaceCard} ${styles.skeletonCard}`}>
              <div className={styles.skelBlock} style={{ height: 28, width: '40%' }} />
              <div className={styles.skelBlock} style={{ height: 20, width: '75%' }} />
              <div className={styles.skelBlock} style={{ height: 36 }} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <h2 className={styles.couponSectionTitle}>
            Available for your bag ({available.length})
          </h2>

          {available.length === 0 ? (
            <div className={styles.surfaceCard} style={{ padding: 20, marginBottom: 16 }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--q-slate)' }}>
                {subtotal === 0
                  ? 'Add sneakers to your bag to unlock coupons.'
                  : 'No coupons qualify for your current subtotal yet — check the unlockable offers below.'}
              </p>
            </div>
          ) : (
            <div className={styles.couponGrid}>
              {available.map(({ coupon, discount }) => {
                const isApplied = appliedCouponCode === coupon.code;
                const isBest = coupon.code === bestCode;
                const showTerms = !!expandedTerms[coupon.code];

                return (
                  <article key={coupon.code} className={`${styles.surfaceCard} ${styles.couponCard}`}>
                    <div className={styles.couponTop}>
                      <span className={styles.couponCodePill}>{coupon.code}</span>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {isBest && <span className={styles.bestOfferBadge}>BEST OFFER</span>}
                        <button
                          type="button"
                          className={styles.btnSecondary}
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => handleCopy(coupon.code)}
                        >
                          {copiedCode === coupon.code ? 'Copied ✓' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: 'var(--q-slate)' }}>
                        {coupon.title}
                      </h3>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--q-slate)', opacity: 0.78 }}>
                        {coupon.description}
                      </p>
                    </div>

                    <div className={styles.couponMeta}>
                      <span>Min order: {formatINR(coupon.minOrder)}</span>
                      <span>Expires: {coupon.expiry}</span>
                      <span style={{ color: 'var(--q-blue)', fontWeight: 800 }}>
                        Saves {formatINR(discount)}
                      </span>
                    </div>

                    <div>
                      <button
                        type="button"
                        className={styles.btnDangerLink}
                        style={{ color: 'var(--q-slate)', padding: 0 }}
                        aria-expanded={showTerms}
                        onClick={() => toggleTerms(coupon.code)}
                      >
                        {showTerms ? 'Hide terms ▲' : 'View terms ▼'}
                      </button>
                      {showTerms && (
                        <ul className={styles.couponTerms}>
                          {coupon.terms.map((t, idx) => (
                            <li key={idx}>{t}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                      {isApplied ? (
                        <button
                          type="button"
                          className={styles.btnSecondary}
                          style={{ width: '100%' }}
                          onClick={removeCoupon}
                        >
                          Applied ✓ (Click to Remove)
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.btnPrimary}
                          style={{ width: '100%' }}
                          onClick={() => handleApplyCard(coupon.code)}
                        >
                          Apply & Save {formatINR(discount)}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <h2 className={styles.couponSectionTitle}>
            Unavailable ({unavailable.length})
          </h2>

          <div className={styles.couponGrid}>
            {unavailable.map(({ coupon, reason }) => {
              const showTerms = !!expandedTerms[coupon.code];
              return (
                <article
                  key={coupon.code}
                  className={`${styles.surfaceCard} ${styles.couponCard}`}
                  data-disabled="true"
                >
                  <div className={styles.couponTop}>
                    <span className={styles.couponCodePill}>{coupon.code}</span>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => handleCopy(coupon.code)}
                    >
                      {copiedCode === coupon.code ? 'Copied ✓' : 'Copy'}
                    </button>
                  </div>

                  <div>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: 'var(--q-slate)' }}>
                      {coupon.title}
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--q-slate)', opacity: 0.78 }}>
                      {coupon.description}
                    </p>
                  </div>

                  <div className={styles.couponMeta}>
                    <span>Min order: {formatINR(coupon.minOrder)}</span>
                    <span>Expires: {coupon.expiry}</span>
                  </div>

                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'color-mix(in srgb, var(--q-crimson) 10%, transparent)',
                      color: 'var(--q-crimson)',
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    {reason}
                  </div>

                  <div>
                    <button
                      type="button"
                      className={styles.btnDangerLink}
                      style={{ color: 'var(--q-slate)', padding: 0 }}
                      aria-expanded={showTerms}
                      onClick={() => toggleTerms(coupon.code)}
                    >
                      {showTerms ? 'Hide terms ▲' : 'View terms ▼'}
                    </button>
                    {showTerms && (
                      <ul className={styles.couponTerms}>
                        {coupon.terms.map((t, idx) => (
                          <li key={idx}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
