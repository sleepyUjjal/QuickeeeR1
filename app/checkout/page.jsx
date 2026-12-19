'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { VARIANTS } from '@/data/products';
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
import { COD_MAX_AMOUNT, calculateBagSummary } from '@/lib/pricing';
import {
  DEFAULT_DELIVERY_SLOT_ID,
  DELIVERY_SLOTS,
  DELIVERY_TIERS,
  getDeliverySlot,
} from '@/lib/deliverySlots';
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

const PAY_FORM_ID = 'checkout-payment-form';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    hydrated,
    bag,
    appliedCoupon,
    savedAddresses,
    selectedAddressId,
    setSelectedAddressId,
    addAddress,
    lastPaymentMethod,
    setLastPaymentMethod,
    savedCards,
    lastUsedCardId,
    setLastUsedCardId,
    addOrder,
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

  const [deliverySlotId, setDeliverySlotId] = useState(DEFAULT_DELIVERY_SLOT_ID);

  const [payMethod, setPayMethod] = useState('upi');
  const [upiApp, setUpiApp] = useState('');
  const [upiId, setUpiId] = useState('');

  const [selectedSavedCardId, setSelectedSavedCardId] = useState('');
  const [savedCardCvv, setSavedCardCvv] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');

  const [selectedBank, setSelectedBank] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const submitLockRef = useRef(false);

  const panelRef = useRef(null);
  const cardNumberRef = useRef(null);
  const cardExpiryRef = useRef(null);
  const cardCvvRef = useRef(null);
  const cardNameRef = useRef(null);
  const savedCvvRef = useRef(null);

  const checkoutSummary = useMemo(
    () => calculateBagSummary(bag, VARIANTS, appliedCoupon, deliverySlotId),
    [bag, appliedCoupon, deliverySlotId]
  );

  const codAllowed = checkoutSummary.amountPayable < COD_MAX_AMOUNT;

  // Remember the last used method on load
  useEffect(() => {
    if (hydrated && lastPaymentMethod) {
      setPayMethod(lastPaymentMethod);
    }
  }, [hydrated, lastPaymentMethod]);

  // Fall back to UPI if the current method becomes unavailable (e.g. COD over limit)
  useEffect(() => {
    if (hydrated && !codAllowed) {
      setPayMethod((current) => (current === 'cod' ? 'upi' : current));
    }
  }, [hydrated, codAllowed]);

  // Preselect the last used saved card
  useEffect(() => {
    if (hydrated && lastPaymentMethod === 'card' && lastUsedCardId) {
      setSelectedSavedCardId(lastUsedCardId);
    }
  }, [hydrated, lastPaymentMethod, lastUsedCardId]);

  // Close the mobile summary sheet with Escape
  useEffect(() => {
    if (!mobileSummaryOpen) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileSummaryOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSummaryOpen]);

  const handlePayTabKeyDown = (event, currentId) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    const ids = ['upi', 'card', 'netbanking', ...(codAllowed ? ['cod'] : [])];
    const currentIndex = ids.indexOf(currentId);
    if (currentIndex < 0) return;
    event.preventDefault();
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % ids.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + ids.length) % ids.length;
    else if (event.key === 'Home') nextIndex = 0;
    else nextIndex = ids.length - 1;
    const nextId = ids[nextIndex];
    setPayMethod(nextId);
    const nextTab = document.getElementById(`tab-${nextId}`);
    if (nextTab) nextTab.focus();
  };

  const cardBrand = detectCardBrand(cardNumber);

  const selectedAddress = useMemo(
    () => savedAddresses.find((a) => a.id === selectedAddressId) || savedAddresses[0],
    [savedAddresses, selectedAddressId]
  );

  const selectedSlot = getDeliverySlot(deliverySlotId) || DELIVERY_SLOTS[0];

  const selectedSavedCard = useMemo(
    () => savedCards.find((c) => c.id === selectedSavedCardId) || null,
    [savedCards, selectedSavedCardId]
  );

  const isPaymentValid = useMemo(() => {
    if (!selectedAddress || checkoutSummary.itemCount === 0) return false;
    if (payMethod === 'upi') {
      return Boolean(upiApp) || isValidUpiId(upiId);
    }
    if (payMethod === 'card') {
      if (selectedSavedCard) {
        return /^\d{3,4}$/.test(savedCardCvv);
      }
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
    checkoutSummary.itemCount,
    payMethod,
    upiApp,
    upiId,
    selectedSavedCard,
    savedCardCvv,
    cardNumber,
    cardExpiry,
    cardCvv,
    cardName,
    selectedBank,
    codAllowed,
  ]);

  const attemptLabel = useMemo(() => {
    if (payMethod === 'upi') {
      return upiApp ? `UPI (${upiApp})` : `UPI (${upiId.trim() || 'Verified'})`;
    }
    if (payMethod === 'card') {
      if (selectedSavedCard) {
        return `${selectedSavedCard.brand} •••• ${selectedSavedCard.last4}`;
      }
      const digits = cardNumber.replace(/\D/g, '');
      return `${cardBrand || 'Card'} •••• ${digits.slice(-4) || '4242'}`;
    }
    if (payMethod === 'netbanking') {
      return `Net Banking (${selectedBank || 'Bank'})`;
    }
    return 'Cash on Delivery';
  }, [payMethod, upiApp, upiId, selectedSavedCard, cardNumber, cardBrand, selectedBank]);

  const focusActivePanel = () => {
    setTimeout(() => {
      const el = panelRef.current?.querySelector('input, select, button');
      if (el && !el.disabled) el.focus();
    }, 0);
  };

  const handleCardNumberChange = (e) => {
    if (selectedSavedCardId) setSelectedSavedCardId('');
    const formatted = formatCardNumber(e.target.value);
    setCardNumber(formatted);
    if (formatted.replace(/\D/g, '').length >= 16) {
      requestAnimationFrame(() => cardExpiryRef.current?.focus());
    }
  };

  const handleExpiryChange = (e) => {
    const formatted = formatExpiry(e.target.value);
    setCardExpiry(formatted);
    if (formatted.length === 5 && isValidExpiry(formatted)) {
      requestAnimationFrame(() => cardCvvRef.current?.focus());
    }
  };

  const handleCvvChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCardCvv(value);
    if (value.length === 3) {
      requestAnimationFrame(() => cardNameRef.current?.focus());
    }
  };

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
    setMobileSummaryOpen(false);
    setLastPaymentMethod(payMethod);
    if (payMethod === 'card' && selectedSavedCard) {
      setLastUsedCardId(selectedSavedCard.id);
    }

    let paymentDetails = {};
    if (payMethod === 'upi') {
      paymentDetails = { upiApp, upiId: upiId.trim() };
    } else if (payMethod === 'card') {
      if (selectedSavedCard) {
        paymentDetails = {
          brand: selectedSavedCard.brand,
          last4: selectedSavedCard.last4,
          saved: true,
        };
      } else {
        const digits = cardNumber.replace(/\D/g, '');
        paymentDetails = { brand: cardBrand || 'Card', last4: digits.slice(-4) };
      }
    } else if (payMethod === 'netbanking') {
      paymentDetails = { bank: selectedBank };
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: bag,
          address: selectedAddress,
          paymentMethod: payMethod,
          paymentDetails,
          couponCode: checkoutSummary.appliedCoupon?.code || null,
          deliverySlotId: selectedSlot.id,
          deliverySlot: `${selectedSlot.label}, ${selectedSlot.note}`,
        }),
      });
      const data = await res.json();

      if (res.status === 402 || data?.code === 'PAYMENT_FAILED') {
        setLastOrder({
          failed: true,
          error: data.error,
          amountPayable: checkoutSummary.amountPayable,
          paymentMethodLabel: attemptLabel,
        });
        router.push('/success?status=failed');
        return;
      }

      if (!res.ok || !data.success) {
        setSubmitError(data.error || 'Payment failed. Please check your details.');
        return;
      }

      addOrder(data);
      clearBagAfterOrder();
      router.push('/success');
    } catch {
      setSubmitError('Network error while processing payment. Please try again.');
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const productsById = new Map(VARIANTS.map((p) => [p.id, p]));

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
    <div className={`${styles.pageWrap} ${styles.checkoutPage}`}>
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
                aria-expanded={showNewAddr}
                aria-controls="new-address-form"
              >
                {showNewAddr ? 'Cancel' : '+ Add New Address'}
              </button>
            </div>

            <div className={styles.addressList} role="radiogroup" aria-label="Saved delivery addresses">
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
              <form
                id="new-address-form"
                onSubmit={handleSaveAddress}
                className={styles.formGrid}
                noValidate
              >
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="addr-name">Full Name</label>
                  <input
                    id="addr-name"
                    name="name"
                    autoComplete="name"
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
                    name="tel"
                    autoComplete="tel-national"
                    inputMode="numeric"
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
                    name="address-line1"
                    autoComplete="address-line1"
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
                    name="address-level2"
                    autoComplete="address-level2"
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
                    name="postal-code"
                    autoComplete="postal-code"
                    inputMode="numeric"
                    className={styles.fieldInput}
                    value={newAddr.pincode}
                    maxLength={6}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="560038"
                  />
                </div>
                {addrError && (
                  <div className={`${styles.fieldError} ${styles.fieldGroupFull}`} role="alert">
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

          {/* 2. Delivery Slot */}
          <section className={`${styles.surfaceCard} ${styles.panelCard}`} aria-labelledby="slot-heading">
            <div className={styles.panelHeader}>
              <h2 id="slot-heading" className={styles.panelTitle}>
                2. Delivery Slot
              </h2>
            </div>
            <div className={styles.slotGrid} role="radiogroup" aria-label="Choose a delivery slot">
              {DELIVERY_SLOTS.map((slot) => {
                const tier = DELIVERY_TIERS[slot.tier];
                const free = tier.surcharge === 0;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    role="radio"
                    aria-checked={deliverySlotId === slot.id}
                    className={styles.slotCard}
                    data-active={deliverySlotId === slot.id}
                    onClick={() => setDeliverySlotId(slot.id)}
                  >
                    <span className={styles.slotTop}>
                      <strong>{slot.label}</strong>
                      <span className={styles.slotPrice} data-free={free}>
                        {free ? 'Original fee' : `+ ${formatINR(tier.surcharge)}`}
                      </span>
                    </span>
                    <span className={styles.slotNote}>{slot.note}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Payment Method */}
          <form
            id={PAY_FORM_ID}
            className={`${styles.surfaceCard} ${styles.panelCard}`}
            onSubmit={(e) => {
              e.preventDefault();
              handlePay();
            }}
            noValidate
            aria-labelledby="pay-heading"
          >
            <div className={styles.panelHeader}>
              <h2 id="pay-heading" className={styles.panelTitle}>
                3. Payment Method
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
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={payMethod === tab.id}
                  aria-controls="payment-panel"
                  tabIndex={payMethod === tab.id ? 0 : -1}
                  className={styles.payTab}
                  data-active={payMethod === tab.id}
                  disabled={tab.disabled}
                  onKeyDown={(e) => handlePayTabKeyDown(e, tab.id)}
                  onClick={() => {
                    setPayMethod(tab.id);
                    focusActivePanel();
                  }}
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

            <div
              id="payment-panel"
              ref={panelRef}
              role="tabpanel"
              aria-labelledby={`tab-${payMethod}`}
            >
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
                        aria-pressed={upiApp === app}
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
                      name="upi-id"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className={styles.fieldInput}
                      placeholder="yourname@okaxis"
                      value={upiId}
                      aria-invalid={Boolean(upiId.trim() && !isValidUpiId(upiId))}
                      aria-describedby={upiId.trim() && !isValidUpiId(upiId) ? 'upi-error' : undefined}
                      onChange={(e) => {
                        setUpiId(e.target.value);
                        if (e.target.value.trim()) setUpiApp('');
                      }}
                    />
                    {upiId.trim() && !isValidUpiId(upiId) && (
                      <span id="upi-error" className={styles.fieldError} role="alert">
                        Enter a valid UPI ID (e.g. name@bank).
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Card Panel */}
              {payMethod === 'card' && (
                <div>
                  {savedCards.length > 0 && (
                    <div className={styles.fieldGroup}>
                      <span className={styles.fieldLabel}>Saved cards</span>
                      <div className={styles.savedCardRow}>
                        {savedCards.map((card) => {
                          const active = selectedSavedCardId === card.id;
                          return (
                            <button
                              key={card.id}
                              type="button"
                              className={styles.savedCard}
                              data-active={active}
                              aria-pressed={active}
                              onClick={() => {
                                setSelectedSavedCardId(card.id);
                                setSavedCardCvv('');
                                setCardNumber('');
                                setCardExpiry('');
                                setCardCvv('');
                                setCardName('');
                                requestAnimationFrame(() => savedCvvRef.current?.focus());
                              }}
                            >
                              <span className={styles.brandBadge}>{card.brand}</span>
                              <strong>•••• {card.last4}</strong>
                              <span>Exp {card.expiry}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {selectedSavedCard && (
                    <div className={`${styles.fieldGroup} ${styles.savedCvvGroup}`}>
                      <label className={styles.fieldLabel} htmlFor="saved-card-cvv">
                        CVV for {selectedSavedCard.brand} •••• {selectedSavedCard.last4}
                      </label>
                      <input
                        id="saved-card-cvv"
                        ref={savedCvvRef}
                        type="password"
                        name="saved-card-cvv"
                        autoComplete="cc-csc"
                        inputMode="numeric"
                        maxLength={4}
                        className={styles.fieldInput}
                        placeholder="•••"
                        value={savedCardCvv}
                        aria-invalid={Boolean(savedCardCvv && savedCardCvv.length < 3)}
                        aria-describedby={savedCardCvv && savedCardCvv.length < 3 ? 'saved-cvv-error' : undefined}
                        onChange={(e) => setSavedCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      />
                      {savedCardCvv && savedCardCvv.length < 3 && (
                        <span id="saved-cvv-error" className={styles.fieldError} role="alert">
                          Enter the 3–4 digit CVV to confirm this card.
                        </span>
                      )}
                    </div>
                  )}

                  <div className={styles.savedDivider}>
                    {savedCards.length > 0 ? 'Or use a new card' : 'Card details'}
                  </div>

                  <div className={styles.formGrid}>
                    <div className={`${styles.fieldGroup} ${styles.fieldGroupFull}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label className={styles.fieldLabel} htmlFor="card-num">Card Number</label>
                        {cardBrand && <span className={styles.brandBadge}>{cardBrand}</span>}
                      </div>
                      <input
                        id="card-num"
                        ref={cardNumberRef}
                        name="cc-number"
                        autoComplete="cc-number"
                        inputMode="numeric"
                        className={styles.fieldInput}
                        placeholder="4111 1111 1111 1111"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel} htmlFor="card-exp">Expiry (MM/YY)</label>
                      <input
                        id="card-exp"
                        ref={cardExpiryRef}
                        name="cc-exp"
                        autoComplete="cc-exp"
                        inputMode="numeric"
                        className={styles.fieldInput}
                        placeholder="08/28"
                        value={cardExpiry}
                        aria-invalid={Boolean(cardExpiry.length === 5 && !isValidExpiry(cardExpiry))}
                        aria-describedby={cardExpiry.length === 5 && !isValidExpiry(cardExpiry) ? 'exp-error' : undefined}
                        onChange={handleExpiryChange}
                      />
                      {cardExpiry.length === 5 && !isValidExpiry(cardExpiry) && (
                        <span id="exp-error" className={styles.fieldError} role="alert">
                          Enter a valid future MM/YY.
                        </span>
                      )}
                    </div>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel} htmlFor="card-cvv">CVV</label>
                      <input
                        id="card-cvv"
                        ref={cardCvvRef}
                        name="cc-csc"
                        type="password"
                        autoComplete="cc-csc"
                        className={styles.fieldInput}
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="•••"
                        value={cardCvv}
                        onChange={handleCvvChange}
                      />
                    </div>
                    <div className={`${styles.fieldGroup} ${styles.fieldGroupFull}`}>
                      <label className={styles.fieldLabel} htmlFor="card-name">Name on Card</label>
                      <input
                        id="card-name"
                        ref={cardNameRef}
                        name="cc-name"
                        autoComplete="cc-name"
                        className={styles.fieldInput}
                        placeholder="UJJALDEEP"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                      />
                    </div>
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
                        aria-pressed={selectedBank === bank}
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
                      name="bank"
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
                  Pay {formatINR(checkoutSummary.amountPayable)} via cash or UPI QR at your doorstep when your sneakers arrive.
                </p>
              )}
            </div>

            <span className="sr-only" role="status" aria-live="polite">
              {submitting ? 'Processing payment, please wait.' : submitError || ''}
            </span>
          </form>
        </div>

        {/* Sticky Order Summary */}
        <aside className={`${styles.surfaceCard} ${styles.stickySummary}`} aria-label="Order summary">
          <h2 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 900, color: 'var(--q-slate)' }}>
            Order Summary ({checkoutSummary.itemCount})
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
            <span>{formatINR(checkoutSummary.totalMrp)}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Discounts</span>
            <span style={{ color: 'var(--q-blue)' }}>−{formatINR(checkoutSummary.totalSavings)}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Delivery Fee</span>
            <span>{checkoutSummary.deliveryFee === 0 ? 'FREE' : formatINR(checkoutSummary.deliveryFee)}</span>
          </div>
          {checkoutSummary.slotSurcharge > 0 && (
            <div className={styles.summaryRow}>
              <span>{checkoutSummary.slotTierLabel} delivery</span>
              <span>{formatINR(checkoutSummary.slotSurcharge)}</span>
            </div>
          )}
          <div className={styles.summaryRow}>
            <span>Delivery Slot</span>
            <span style={{ fontWeight: 800 }}>
              {selectedSlot.label} · {selectedSlot.note}
            </span>
          </div>
          <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
            <span>Total Payable</span>
            <span>{formatINR(checkoutSummary.amountPayable)}</span>
          </div>

          {submitError && (
            <p className={styles.couponError} role="alert" style={{ marginBottom: 10 }}>
              {submitError}
            </p>
          )}

          <button
            type="submit"
            form={PAY_FORM_ID}
            className={`${styles.btnPrimary} ${styles.desktopPayBtn}`}
            style={{ width: '100%', marginTop: 12 }}
            disabled={!isPaymentValid || submitting}
            aria-busy={submitting}
          >
            {submitting
              ? 'Processing payment...'
              : `Pay ${formatINR(checkoutSummary.amountPayable)}`}
          </button>
        </aside>
      </div>

      {/* Mobile order summary sheet */}
      {mobileSummaryOpen && (
        <section
          id="mobile-order-summary"
          className={styles.mobileSummarySheet}
          aria-label="Order summary"
        >
          <div className={styles.mobileSummaryHead}>
            <strong>Order Summary ({checkoutSummary.itemCount})</strong>
            <button
              type="button"
              className={styles.btnDangerLink}
              onClick={() => setMobileSummaryOpen(false)}
            >
              Close
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            {bag.map((item) => {
              const p = productsById.get(item.productId);
              if (!p) return null;
              return (
                <div
                  key={`m-${item.productId}-${item.size}`}
                  style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, fontWeight: 600 }}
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
            <span>{formatINR(checkoutSummary.totalMrp)}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Discounts</span>
            <span style={{ color: 'var(--q-blue)' }}>−{formatINR(checkoutSummary.totalSavings)}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Delivery Fee</span>
            <span>{checkoutSummary.deliveryFee === 0 ? 'FREE' : formatINR(checkoutSummary.deliveryFee)}</span>
          </div>
          {checkoutSummary.slotSurcharge > 0 && (
            <div className={styles.summaryRow}>
              <span>{checkoutSummary.slotTierLabel} delivery</span>
              <span>{formatINR(checkoutSummary.slotSurcharge)}</span>
            </div>
          )}
          <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
            <span>Total Payable</span>
            <span>{formatINR(checkoutSummary.amountPayable)}</span>
          </div>
        </section>
      )}

      {/* Mobile sticky pay bar */}
      <div className={styles.mobilePayBar}>
        <button
          type="button"
          className={styles.mobilePayInfo}
          onClick={() => setMobileSummaryOpen((v) => !v)}
          aria-expanded={mobileSummaryOpen}
          aria-controls="mobile-order-summary"
        >
          <span>
            Total payable {mobileSummaryOpen ? '▾' : '▴'}
          </span>
          <strong>{formatINR(checkoutSummary.amountPayable)}</strong>
        </button>
        <button
          type="submit"
          form={PAY_FORM_ID}
          className={styles.btnPrimary}
          disabled={!isPaymentValid || submitting}
          aria-busy={submitting}
        >
          {submitting ? 'Processing…' : `Pay ${formatINR(checkoutSummary.amountPayable)}`}
        </button>
      </div>
    </div>
  );
}
