'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PRODUCTS } from '@/data/products';
import { useStore } from '@/context/StoreContext';
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  formatINR,
  isValidCardNumber,
  isValidCvv,
  isValidExpiry,
  isValidUpiId,
} from '@/lib/format';
import { COD_MAX_AMOUNT } from '@/lib/pricing';
import styles from '@/components/screens/screens.module.css';

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm'];
const QUICK_BANKS = ['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank'];
const ALL_BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'SBI',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Yes Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'IDFC First Bank',
];

export default function CheckoutPage() {
  const router = useRouter();
  const {
    hydrated,
    bag,
    summary,
    savedAddresses,
    selectedAddressId,
    setSelectedAddressId,
    addAddress,
    lastPaymentMethod,
    setLastPaymentMethod,
    setLastOrder,
    clearBagAfterOrder,
  } = useStore();

  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    name: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    pincode: '',
    tag: 'Home',
  });
  const [addrError, setAddrError] = useState('');

  const [payMethod, setPayMethod] = useState('upi');
  const [upiApp, setUpiApp] = useState('');
  const [upiId, setUpiId] = useState('');

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');

  const [selectedBank, setSelectedBank] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const submitLockRef = useRef(false);

  // Sync remembered payment method
  useEffect(() => {
    if (hydrated && lastPaymentMethod) {
      if (lastPaymentMethod === 'cod' && summary.amountPayable >= COD_MAX_AMOUNT) {
        setPayMethod('upi');
      } else {
        setPayMethod(lastPaymentMethod);
      }
    }
  }, [hydrated, lastPaymentMethod, summary.amountPayable]);

  const codAllowed = summary.amountPayable < COD_MAX_AMOUNT;
  const cardBrand = detectCardBrand(cardNumber);

  const selectedAddress = useMemo(
    () => savedAddresses.find((a) => a.id === selectedAddressId) || savedAddresses[0],
    [savedAddresses, selectedAddressId]
  );

  const isPaymentValid = useMemo(() => {
    if (!selectedAddress || summary.itemCount === 0) return false;
    if (payMethod === 'upi') {
      return Boolean(upiApp) || isValidUpiId(upiId);
    }
    if (payMethod === 'card') {
      return (
        isValidCardNumber(cardNumber) &&
        isValidExpiry(cardExpiry) &&
        isValidCvv(cardCvv) &&
        cardName.trim().length >= 2
      );
    }
    if (payMethod === 'netbanking') {
      return Boolean(selectedBank);
    }
    if (payMethod === 'cod') {
      return codAllowed;
    }
    return false;
  }, [
    selectedAddress,
    summary.itemCount,
    payMethod,
    upiApp,
    upiId,
    cardNumber,
    cardExpiry,
    cardCvv,
    cardName,
    selectedBank,
    codAllowed,
  ]);

  const handleSaveAddress = (e) => {
    e.preventDefault();
    if (
      !newAddr.name.trim() ||
      !/^\d{10}$/.test(newAddr.phone.trim()) ||
      !newAddr.line1.trim() ||
      !newAddr.city.trim() ||
      !/^\d{6}$/.test(newAddr.pincode.trim())
    ) {
      setAddrError('Enter name, 10-digit phone, street address, city, and 6-digit pincode.');
      return;
    }
    setAddrError('');
    addAddress({
      ...newAddr,
      state: newAddr.state.trim() || 'India',
    });
    setNewAddr({ name: '', phone: '', line1: '', city: '', state: '', pincode: '', tag: 'Home' });
    setShowNewAddr(false);
  };

  const handlePay = async () => {
    if (!isPaymentValid || submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    setLastPaymentMethod(payMethod);

    const digits = cardNumber.replace(/\D/g, '');
    const paymentDetails =
      payMethod === 'upi'
        ? { upiApp, upiId: upiId.trim() }
        : payMethod === 'card'
        ? { brand: cardBrand || 'Card', last4: digits.slice(-4) }
        : payMethod === 'netbanking'
        ? { bank: selectedBank }
        : {};

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: bag,
          address: selectedAddress,
          paymentMethod: payMethod,
          paymentDetails,
          couponCode: summary.appliedCoupon?.code || null,
        }),
      });
      const data = await res.json();

      if (res.status === 402 || data?.code === 'PAYMENT_FAILED') {
        setLastOrder({
          failed: true,
          error: data.error,
          amountPayable: summary.amountPayable,
          paymentMethodLabel: `UPI (${upiId.trim()})`,
        });
        router.push('/success?status=failed');
        return;
      }

      if (!res.ok || !data.success) {
        setSubmitError(data.error || 'Payment failed. Please check your details.');
        return;
      }

      setLastOrder(data);
      clearBagAfterOrder();
      router.push('/success');
    } catch {
      setSubmitError('Network error while processing payment. Please try again.');
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const productsById = new Map(PRODUCTS.map((p) => [p.id, p]));

  if (!hydrated) {
    return (
      <div className={styles.pageWrap}>
        <div className={styles.surfaceCard} style={{ padding: 32, textAlign: 'center' }}>
          Loading checkout...
        </div>
      </div>
    );
  }

  if (bag.length === 0) {
    return (
      <div className={styles.pageWrap}>
        <div className={`${styles.surfaceCard} ${styles.emptyState}`}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--q-slate)' }}>
            Nothing to check out yet
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--q-slate)', opacity: 0.75 }}>
            Add a pair of Aero Drift sneakers to your bag first.
          </p>
          <Link href="/catalogue" className={styles.btnPrimary}>
            Browse Sneakers
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageWrap}>
      <div className={styles.sectionHeader}>
        <div>
          <h1 className={styles.pageTitle}>Checkout & Payment</h1>
          <p className={styles.pageSub}>
            Mocked secure checkout · No real card details are stored.
          </p>
        </div>
        <Link href="/bag" className={styles.btnSecondary}>
          ← Back to Bag
        </Link>
      </div>

      <div className={styles.twoCol}>
        <div className={styles.checkoutStack}>
          {/* 1. Delivery Address */}
          <section className={`${styles.surfaceCard} ${styles.panelCard}`} aria-labelledby="addr-heading">
            <div className={styles.panelHeader}>
              <h2 id="addr-heading" className={styles.panelTitle}>
                1. Delivery Address
              </h2>
              <button
                type="button"
                className={styles.btnSecondary}
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={() => setShowNewAddr((v) => !v)}
              >
                {showNewAddr ? 'Cancel' : '+ Add New Address'}
              </button>
            </div>

            <div className={styles.addressList}>
              {savedAddresses.map((addr) => {
                const selected = addr.id === selectedAddress?.id;
                return (
                  <label
                    key={addr.id}
                    className={styles.addressCard}
                    data-selected={selected}
                  >
                    <input
                      type="radio"
                      name="deliveryAddress"
                      checked={selected}
                      onChange={() => setSelectedAddressId(addr.id)}
                      style={{ marginTop: 3 }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 14, color: 'var(--q-slate)' }}>
                          {addr.name}
                        </strong>
                        <span className={styles.addressTag}>{addr.tag}</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--q-slate)', opacity: 0.85, marginTop: 3 }}>
                        {addr.line1}, {addr.city} — {addr.pincode}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--q-slate)', opacity: 0.65, marginTop: 2 }}>
                        Phone: +91 {addr.phone}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            {showNewAddr && (
              <form onSubmit={handleSaveAddress} className={styles.formGrid}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="addr-name">Full Name</label>
                  <input
                    id="addr-name"
                    className={styles.fieldInput}
                    value={newAddr.name}
                    onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })}
                    placeholder="e.g. Ujjaldeep"
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="addr-phone">10-Digit Phone</label>
                  <input
                    id="addr-phone"
                    className={styles.fieldInput}
                    value={newAddr.phone}
                    maxLength={10}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value.replace(/\D/g, '') })}
                    placeholder="9876543210"
                  />
                </div>
                <div className={`${styles.fieldGroup} ${styles.fieldGroupFull}`}>
                  <label className={styles.fieldLabel} htmlFor="addr-line1">Street / Flat / Area</label>
                  <input
                    id="addr-line1"
                    className={styles.fieldInput}
                    value={newAddr.line1}
                    onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                    placeholder="House / Flat no., Street, Landmark"
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="addr-city">City</label>
                  <input
                    id="addr-city"
                    className={styles.fieldInput}
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    placeholder="Bengaluru"
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="addr-pin">6-Digit Pincode</label>
                  <input
                    id="addr-pin"
                    className={styles.fieldInput}
                    value={newAddr.pincode}
                    maxLength={6}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="560038"
                  />
                </div>
                {addrError && (
                  <div className={`${styles.fieldError} ${styles.fieldGroupFull}`}>
                    {addrError}
                  </div>
                )}
                <div className={styles.fieldGroupFull}>
                  <button type="submit" className={styles.btnPrimary}>
                    Save & Use Address
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* 2. Payment Method */}
          <section className={`${styles.surfaceCard} ${styles.panelCard}`} aria-labelledby="pay-heading">
            <div className={styles.panelHeader}>
              <h2 id="pay-heading" className={styles.panelTitle}>
                2. Payment Method
              </h2>
            </div>

            <div className={styles.payTabs} role="tablist" aria-label="Payment methods">
              {[
                { id: 'upi', label: 'UPI' },
                { id: 'card', label: 'Card' },
                { id: 'netbanking', label: 'Net Banking' },
                { id: 'cod', label: 'Cash on Delivery', disabled: !codAllowed },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={payMethod === tab.id}
                  className={styles.payTab}
                  data-active={payMethod === tab.id}
                  disabled={tab.disabled}
                  onClick={() => setPayMethod(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {!codAllowed && (
              <p style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 700, color: 'var(--q-mist)' }}>
                Cash on Delivery is available only for orders under {formatINR(COD_MAX_AMOUNT)}.
              </p>
            )}

            {/* UPI Panel */}
            {payMethod === 'upi' && (
              <div>
                <div className={styles.quickPickRow}>
                  {UPI_APPS.map((app) => (
                    <button
                      key={app}
                      type="button"
                      className={styles.chip}
                      data-active={upiApp === app}
                      onClick={() => {
                        setUpiApp(app);
                        setUpiId('');
                      }}
                    >
                      {app}
                    </button>
                  ))}
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="upi-id">
                    Or enter UPI ID (tip: try <code>fail@upi</code> to test failure retry)
                  </label>
                  <input
                    id="upi-id"
                    className={styles.fieldInput}
                    placeholder="yourname@okaxis"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                      if (e.target.value.trim()) setUpiApp('');
                    }}
                  />
                  {upiId.trim() && !isValidUpiId(upiId) && (
                    <span className={styles.fieldError}>
                      Enter a valid UPI ID (e.g. name@bank).
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Card Panel */}
            {payMethod === 'card' && (
              <div className={styles.formGrid}>
                <div className={`${styles.fieldGroup} ${styles.fieldGroupFull}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className={styles.fieldLabel} htmlFor="card-num">Card Number</label>
                    {cardBrand && <span className={styles.brandBadge}>{cardBrand}</span>}
                  </div>
                  <input
                    id="card-num"
                    className={styles.fieldInput}
                    inputMode="numeric"
                    placeholder="4111 1111 1111 1111"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="card-exp">Expiry (MM/YY)</label>
                  <input
                    id="card-exp"
                    className={styles.fieldInput}
                    inputMode="numeric"
                    placeholder="08/28"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                  />
                  {cardExpiry.length === 5 && !isValidExpiry(cardExpiry) && (
                    <span className={styles.fieldError}>Enter a valid future MM/YY.</span>
                  )}
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="card-cvv">CVV</label>
                  <input
                    id="card-cvv"
                    type="password"
                    className={styles.fieldInput}
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="•••"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  />
                </div>
                <div className={`${styles.fieldGroup} ${styles.fieldGroupFull}`}>
                  <label className={styles.fieldLabel} htmlFor="card-name">Name on Card</label>
                  <input
                    id="card-name"
                    className={styles.fieldInput}
                    placeholder="UJJALDEEP"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Net Banking Panel */}
            {payMethod === 'netbanking' && (
              <div>
                <div className={styles.quickPickRow}>
                  {QUICK_BANKS.map((bank) => (
                    <button
                      key={bank}
                      type="button"
                      className={styles.chip}
                      data-active={selectedBank === bank}
                      onClick={() => setSelectedBank(bank)}
                    >
                      {bank}
                    </button>
                  ))}
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="bank-select">All Banks</label>
                  <select
                    id="bank-select"
                    className={styles.fieldInput}
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                  >
                    <option value="">Select your bank...</option>
                    {ALL_BANKS.map((bank) => (
                      <option key={bank} value={bank}>
                        {bank}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* COD Panel */}
            {payMethod === 'cod' && (
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--q-slate)' }}>
                Pay {formatINR(summary.amountPayable)} via cash or UPI QR at your doorstep when your sneakers arrive.
              </p>
            )}
          </section>
        </div>

        {/* Sticky Order Summary */}
        <aside className={`${styles.surfaceCard} ${styles.stickySummary}`} aria-label="Order summary">
          <h2 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 900, color: 'var(--q-slate)' }}>
            Order Summary ({summary.itemCount})
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            {bag.map((item) => {
              const p = productsById.get(item.productId);
              if (!p) return null;
              return (
                <div
                  key={`${item.productId}-${item.size}`}
                  style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}
                >
                  <span>
                    {p.name} ({p.colourway}, {item.size}) × {item.qty}
                  </span>
                  <strong>{formatINR(p.price * item.qty)}</strong>
                </div>
              );
            })}
          </div>

          <div className={styles.summaryRow}>
            <span>Total MRP</span>
            <span>{formatINR(summary.totalMrp)}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Discounts</span>
            <span style={{ color: 'var(--q-blue)' }}>−{formatINR(summary.totalSavings)}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Delivery Fee</span>
            <span>{summary.deliveryFee === 0 ? 'FREE' : formatINR(summary.deliveryFee)}</span>
          </div>
          <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
            <span>Total Payable</span>
            <span>{formatINR(summary.amountPayable)}</span>
          </div>

          {submitError && (
            <p className={styles.couponError} role="alert" style={{ marginBottom: 10 }}>
              {submitError}
            </p>
          )}

          <button
            type="button"
            className={styles.btnPrimary}
            style={{ width: '100%', marginTop: 12 }}
            disabled={!isPaymentValid || submitting}
            onClick={handlePay}
          >
            {submitting
              ? 'Processing payment...'
              : `Pay ${formatINR(summary.amountPayable)}`}
          </button>
        </aside>
      </div>
    </div>
  );
}
