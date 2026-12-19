'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  formatINR,
  isValidCardNumber,
  isValidCvv,
  isValidExpiry,
} from '@/lib/format';
import { downloadReceiptPdf } from '@/lib/receiptPdf';
import styles from '@/components/screens/screens.module.css';

const TABS = [
  { id: 'orders', label: 'Previous Orders' },
  { id: 'addresses', label: 'Addresses' },
  { id: 'cards', label: 'Saved Cards' },
];

const EMPTY_ADDRESS = {
  name: '',
  phone: '',
  line1: '',
  city: '',
  state: '',
  pincode: '',
  tag: 'Home',
};

const EMPTY_CARD = {
  number: '',
  expiry: '',
  cvv: '',
  name: '',
};

function formatOrderDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function validateAddress(address) {
  if (!address.name.trim()) return 'Enter the recipient name.';
  if (!/^\d{10}$/.test(address.phone.trim())) return 'Enter a 10-digit phone number.';
  if (!address.line1.trim()) return 'Enter the street / flat / area.';
  if (!address.city.trim()) return 'Enter the city.';
  if (!/^\d{6}$/.test(address.pincode.trim())) return 'Enter a 6-digit pincode.';
  return '';
}

function OrdersPanel() {
  const { hydrated, orders } = useStore();
  const [busyId, setBusyId] = useState('');
  const [receiptError, setReceiptError] = useState('');

  const handleDownload = async (order) => {
    if (busyId) return;
    setBusyId(order.orderId);
    setReceiptError('');
    try {
      await downloadReceiptPdf(order);
    } catch {
      setReceiptError('Could not generate the receipt PDF. Please try again.');
    } finally {
      setBusyId('');
    }
  };

  if (!hydrated) {
    return (
      <div className={`${styles.surfaceCard} ${styles.successLoading}`}>
        Loading your orders…
      </div>
    );
  }

  return (
    <section
      className={`${styles.surfaceCard} ${styles.panelCard}`}
      aria-labelledby="orders-heading"
    >
      <div className={styles.panelHeader}>
        <h2 id="orders-heading" className={styles.panelTitle}>
          Previous Orders
        </h2>
        <span className={styles.orderCount}>
          {orders.length} {orders.length === 1 ? 'order' : 'orders'}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className={styles.profileEmpty}>
          <p style={{ margin: 0, fontWeight: 800, color: 'var(--q-slate)' }}>
            No orders yet
          </p>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--q-slate)', opacity: 0.72 }}>
            Your completed orders will appear here once you check out.
          </p>
          <Link href="/catalogue" className={styles.btnPrimary}>
            Browse Sneakers
          </Link>
        </div>
      ) : (
        <div className={styles.orderHistoryList}>
          {orders.map((order) => {
            const items = Array.isArray(order.items) ? order.items : [];
            const address = order.address;
            const busy = busyId === order.orderId;
            return (
              <article key={order.orderId} className={styles.orderHistoryCard}>
                <div className={styles.orderHistoryTop}>
                  <div>
                    <div className={styles.orderHistoryId}>{order.orderId}</div>
                    <div className={styles.orderHistoryDate}>
                      {formatOrderDate(order.createdAt)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className={styles.orderHistoryAmount}>
                      {formatINR(order.summary?.amountPayable)}
                    </div>
                    <span className={styles.orderStatusPill}>Confirmed</span>
                  </div>
                </div>

                <div className={styles.orderHistoryItems}>
                  {items.map((item) => (
                    <div
                      key={`${order.orderId}-${item.productId}-${item.size}`}
                      className={styles.orderHistoryItem}
                    >
                      <span>
                        <strong>{item.name}</strong> · {item.colourway} · {item.size} × {item.qty}
                      </span>
                      <span>{formatINR(item.price * item.qty)}</span>
                    </div>
                  ))}
                </div>

                <div className={styles.orderHistoryMeta}>
                  <div>
                    <span>Payment</span>
                    <strong>{order.paymentMethodLabel || '—'}</strong>
                  </div>
                  <div>
                    <span>Delivery</span>
                    <strong>
                      {order.deliverySlot || order.estimatedDelivery || 'Standard'}
                    </strong>
                  </div>
                  <div>
                    <span>Ship to</span>
                    <strong>
                      {address
                        ? `${address.name ? `${address.name}, ` : ''}${address.line1}, ${address.city} — ${address.pincode}`
                        : '—'}
                    </strong>
                  </div>
                </div>

                <div className={styles.profileCardActions}>
                  <button
                    type="button"
                    className={styles.profileActionBtn}
                    onClick={() => handleDownload(order)}
                    disabled={Boolean(busyId)}
                    aria-busy={busy}
                  >
                    {busy ? 'Preparing PDF…' : '↓ Download Receipt'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {receiptError && (
        <p className={styles.fieldError} role="alert" style={{ marginTop: 12 }}>
          {receiptError}
        </p>
      )}
    </section>
  );
}

function AddressesPanel() {
  const {
    savedAddresses,
    selectedAddressId,
    setSelectedAddressId,
    addAddress,
    updateAddress,
    deleteAddress,
  } = useStore();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(EMPTY_ADDRESS);
  const [error, setError] = useState('');

  const defaultId = savedAddresses.some((addr) => addr.id === selectedAddressId)
    ? selectedAddressId
    : savedAddresses[0]?.id;

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setDraft(EMPTY_ADDRESS);
    setError('');
  };

  const openAdd = () => {
    setEditingId(null);
    setDraft(EMPTY_ADDRESS);
    setError('');
    setFormOpen(true);
  };

  const openEdit = (address) => {
    setEditingId(address.id);
    setDraft({
      name: address.name || '',
      phone: address.phone || '',
      line1: address.line1 || '',
      city: address.city || '',
      state: address.state || '',
      pincode: address.pincode || '',
      tag: address.tag || 'Home',
    });
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationError = validateAddress(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    const payload = {
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      line1: draft.line1.trim(),
      city: draft.city.trim(),
      state: draft.state.trim() || 'India',
      pincode: draft.pincode.trim(),
      tag: draft.tag || 'Home',
    };
    if (editingId) {
      updateAddress(editingId, payload);
    } else {
      addAddress(payload);
    }
    closeForm();
  };

  const handleDelete = (id) => {
    if (savedAddresses.length <= 1) {
      setError('Keep at least one delivery address.');
      return;
    }
    if (editingId === id) closeForm();
    deleteAddress(id);
  };

  return (
    <section
      className={`${styles.surfaceCard} ${styles.panelCard}`}
      aria-labelledby="addresses-heading"
    >
      <div className={styles.panelHeader}>
        <h2 id="addresses-heading" className={styles.panelTitle}>
          Delivery Addresses
        </h2>
        {!formOpen && (
          <button type="button" className={styles.btnSecondary} onClick={openAdd}>
            + Add New Address
          </button>
        )}
      </div>

      {formOpen && (
        <form
          className={styles.profileFormCard}
          onSubmit={handleSubmit}
          noValidate
          aria-label={editingId ? 'Edit address' : 'Add new address'}
        >
          <h3 className={styles.profileFormTitle}>
            {editingId ? 'Edit Address' : 'Add New Address'}
          </h3>
          <div className={styles.formGrid}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="profile-addr-name">
                Full Name
              </label>
              <input
                id="profile-addr-name"
                name="name"
                autoComplete="name"
                className={styles.fieldInput}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Ujjaldeep"
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="profile-addr-phone">
                10-Digit Phone
              </label>
              <input
                id="profile-addr-phone"
                name="tel"
                autoComplete="tel-national"
                inputMode="numeric"
                className={styles.fieldInput}
                value={draft.phone}
                maxLength={10}
                onChange={(e) =>
                  setDraft({ ...draft, phone: e.target.value.replace(/\D/g, '') })
                }
                placeholder="9876543210"
              />
            </div>
            <div className={`${styles.fieldGroup} ${styles.fieldGroupFull}`}>
              <label className={styles.fieldLabel} htmlFor="profile-addr-line1">
                Street / Flat / Area
              </label>
              <input
                id="profile-addr-line1"
                name="address-line1"
                autoComplete="address-line1"
                className={styles.fieldInput}
                value={draft.line1}
                onChange={(e) => setDraft({ ...draft, line1: e.target.value })}
                placeholder="House / Flat no., Street, Landmark"
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="profile-addr-city">
                City
              </label>
              <input
                id="profile-addr-city"
                name="address-level2"
                autoComplete="address-level2"
                className={styles.fieldInput}
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                placeholder="Bengaluru"
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="profile-addr-state">
                State
              </label>
              <input
                id="profile-addr-state"
                name="address-level1"
                autoComplete="address-level1"
                className={styles.fieldInput}
                value={draft.state}
                onChange={(e) => setDraft({ ...draft, state: e.target.value })}
                placeholder="Karnataka"
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="profile-addr-pin">
                6-Digit Pincode
              </label>
              <input
                id="profile-addr-pin"
                name="postal-code"
                autoComplete="postal-code"
                inputMode="numeric"
                className={styles.fieldInput}
                value={draft.pincode}
                maxLength={6}
                onChange={(e) =>
                  setDraft({ ...draft, pincode: e.target.value.replace(/\D/g, '') })
                }
                placeholder="560038"
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="profile-addr-tag">
                Label
              </label>
              <select
                id="profile-addr-tag"
                name="tag"
                className={styles.fieldInput}
                value={draft.tag}
                onChange={(e) => setDraft({ ...draft, tag: e.target.value })}
              >
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {error && (
            <p className={styles.fieldError} role="alert">
              {error}
            </p>
          )}

          <div className={styles.profileCardActions}>
            <button type="submit" className={styles.btnPrimary}>
              {editingId ? 'Save Changes' : 'Save Address'}
            </button>
            <button type="button" className={styles.btnSecondary} onClick={closeForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {!formOpen && error && (
        <p className={styles.fieldError} role="alert">
          {error}
        </p>
      )}

      {savedAddresses.length === 0 ? (
        <div className={styles.profileEmpty}>
          <p style={{ margin: 0, fontWeight: 800, color: 'var(--q-slate)' }}>
            No delivery addresses saved
          </p>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--q-slate)', opacity: 0.72 }}>
            Add an address to speed up checkout.
          </p>
        </div>
      ) : (
        <div className={styles.profileAddressList}>
          {savedAddresses.map((address) => {
            const isDefault = address.id === defaultId;
            return (
              <div
                key={address.id}
                className={`${styles.addressCard} ${styles.profileAddressCard}`}
                data-selected={isDefault}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className={styles.profileCardHead}>
                    <strong style={{ fontSize: 14, color: 'var(--q-slate)' }}>
                      {address.name}
                    </strong>
                    <span className={styles.addressTag}>{address.tag}</span>
                    {isDefault && <span className={styles.defaultBadge}>Default</span>}
                  </div>
                  <div className={styles.profileAddressLine}>
                    {address.line1}, {address.city}
                    {address.state ? `, ${address.state}` : ''} — {address.pincode}
                  </div>
                  <div className={styles.profileAddressPhone}>Phone: +91 {address.phone}</div>
                </div>
                <div className={styles.profileCardActions}>
                  {!isDefault && (
                    <button
                      type="button"
                      className={styles.profileActionBtn}
                      onClick={() => setSelectedAddressId(address.id)}
                    >
                      Set as default
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.profileActionBtn}
                    onClick={() => openEdit(address)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={styles.btnDangerLink}
                    onClick={() => handleDelete(address.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function CardsPanel() {
  const { savedCards, addCard, updateCard, deleteCard, lastUsedCardId } = useStore();

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_CARD);
  const [formError, setFormError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ holder: '', expiry: '' });
  const [editError, setEditError] = useState('');

  const brand = detectCardBrand(form.number);

  const closeAddForm = () => {
    setFormOpen(false);
    setForm(EMPTY_CARD);
    setFormError('');
  };

  const handleAddCard = (event) => {
    event.preventDefault();
    const digits = form.number.replace(/\D/g, '');
    if (!isValidCardNumber(form.number) || !brand) {
      setFormError('Enter a valid Visa, Mastercard or RuPay card number.');
      return;
    }
    if (!isValidExpiry(form.expiry)) {
      setFormError('Enter a valid future expiry in MM/YY.');
      return;
    }
    if (!isValidCvv(form.cvv)) {
      setFormError('Enter a valid 3 or 4 digit CVV.');
      return;
    }
    if (form.name.trim().length < 2) {
      setFormError('Enter the name on the card.');
      return;
    }
    addCard({
      brand,
      last4: digits.slice(-4),
      holder: form.name.trim().toUpperCase(),
      expiry: form.expiry,
    });
    closeAddForm();
  };

  const startEdit = (card) => {
    setEditingId(card.id);
    setEditDraft({ holder: card.holder, expiry: card.expiry });
    setEditError('');
    setFormOpen(false);
    setFormError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft({ holder: '', expiry: '' });
    setEditError('');
  };

  const handleSaveEdit = (event) => {
    event.preventDefault();
    if (editDraft.holder.trim().length < 2) {
      setEditError('Enter the name on the card.');
      return;
    }
    if (!isValidExpiry(editDraft.expiry)) {
      setEditError('Enter a valid future expiry in MM/YY.');
      return;
    }
    updateCard(editingId, {
      holder: editDraft.holder.trim().toUpperCase(),
      expiry: editDraft.expiry,
    });
    cancelEdit();
  };

  const handleDelete = (id) => {
    if (editingId === id) cancelEdit();
    deleteCard(id);
  };

  return (
    <section
      className={`${styles.surfaceCard} ${styles.panelCard}`}
      aria-labelledby="cards-heading"
    >
      <div className={styles.panelHeader}>
        <h2 id="cards-heading" className={styles.panelTitle}>
          Saved Cards
        </h2>
        {!formOpen && (
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => {
              setEditingId(null);
              setFormError('');
              setFormOpen(true);
            }}
          >
            + Add New Card
          </button>
        )}
      </div>

      {formOpen && (
        <form
          className={styles.profileFormCard}
          onSubmit={handleAddCard}
          noValidate
          aria-label="Add new card"
        >
          <h3 className={styles.profileFormTitle}>Add New Card</h3>
          <div className={styles.formGrid}>
            <div className={`${styles.fieldGroup} ${styles.fieldGroupFull}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className={styles.fieldLabel} htmlFor="profile-card-number">
                  Card Number
                </label>
                {brand && <span className={styles.brandBadge}>{brand}</span>}
              </div>
              <input
                id="profile-card-number"
                name="cc-number"
                autoComplete="cc-number"
                inputMode="numeric"
                className={styles.fieldInput}
                placeholder="4111 1111 1111 1111"
                value={form.number}
                onChange={(e) =>
                  setForm({ ...form, number: formatCardNumber(e.target.value) })
                }
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="profile-card-expiry">
                Expiry (MM/YY)
              </label>
              <input
                id="profile-card-expiry"
                name="cc-exp"
                autoComplete="cc-exp"
                inputMode="numeric"
                className={styles.fieldInput}
                placeholder="08/28"
                value={form.expiry}
                onChange={(e) =>
                  setForm({ ...form, expiry: formatExpiry(e.target.value) })
                }
              />
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="profile-card-cvv">
                CVV
              </label>
              <input
                id="profile-card-cvv"
                name="cc-csc"
                type="password"
                autoComplete="cc-csc"
                inputMode="numeric"
                maxLength={4}
                className={styles.fieldInput}
                placeholder="•••"
                value={form.cvv}
                onChange={(e) =>
                  setForm({
                    ...form,
                    cvv: e.target.value.replace(/\D/g, '').slice(0, 4),
                  })
                }
              />
            </div>
            <div className={`${styles.fieldGroup} ${styles.fieldGroupFull}`}>
              <label className={styles.fieldLabel} htmlFor="profile-card-name">
                Name on Card
              </label>
              <input
                id="profile-card-name"
                name="cc-name"
                autoComplete="cc-name"
                className={styles.fieldInput}
                placeholder="UJJALDEEP"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          </div>

          <p className={styles.profileHint}>
            Only the card brand, last 4 digits, name and expiry are saved. Full card
            number and CVV are never stored.
          </p>

          {formError && (
            <p className={styles.fieldError} role="alert">
              {formError}
            </p>
          )}

          <div className={styles.profileCardActions}>
            <button type="submit" className={styles.btnPrimary}>
              Save Card
            </button>
            <button type="button" className={styles.btnSecondary} onClick={closeAddForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {savedCards.length === 0 ? (
        <div className={styles.profileEmpty}>
          <p style={{ margin: 0, fontWeight: 800, color: 'var(--q-slate)' }}>
            No saved cards
          </p>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--q-slate)', opacity: 0.72 }}>
            Add a card to use it quickly at checkout. Details are stored masked.
          </p>
        </div>
      ) : (
        <div className={styles.profileCardsGrid}>
          {savedCards.map((card) => {
            const isEditing = editingId === card.id;
            const lastUsed = lastUsedCardId === card.id;
            return (
              <div key={card.id} className={styles.profileCardItem}>
                {isEditing ? (
                  <form onSubmit={handleSaveEdit} noValidate aria-label={`Edit ${card.brand} card`}>
                    <div className={styles.profileCardHead}>
                      <span className={styles.brandBadge}>{card.brand}</span>
                      <strong>•••• •••• •••• {card.last4}</strong>
                    </div>
                    <div className={styles.profileInlineFields}>
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel} htmlFor={`edit-card-holder-${card.id}`}>
                          Name on Card
                        </label>
                        <input
                          id={`edit-card-holder-${card.id}`}
                          name="cc-name"
                          autoComplete="cc-name"
                          className={styles.fieldInput}
                          value={editDraft.holder}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, holder: e.target.value })
                          }
                        />
                      </div>
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel} htmlFor={`edit-card-expiry-${card.id}`}>
                          Expiry (MM/YY)
                        </label>
                        <input
                          id={`edit-card-expiry-${card.id}`}
                          name="cc-exp"
                          autoComplete="cc-exp"
                          inputMode="numeric"
                          className={styles.fieldInput}
                          placeholder="08/28"
                          value={editDraft.expiry}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              expiry: formatExpiry(e.target.value),
                            })
                          }
                        />
                      </div>
                    </div>
                    {editError && (
                      <p className={styles.fieldError} role="alert">
                        {editError}
                      </p>
                    )}
                    <div className={styles.profileCardActions}>
                      <button type="submit" className={styles.actionBtnPrimary}>
                        Save
                      </button>
                      <button
                        type="button"
                        className={styles.profileActionBtn}
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className={styles.profileCardHead}>
                      <span className={styles.brandBadge}>{card.brand}</span>
                      <strong className={styles.profileCardNumber}>
                        •••• •••• •••• {card.last4}
                      </strong>
                      {lastUsed && <span className={styles.defaultBadge}>Last used</span>}
                    </div>
                    <div className={styles.profileCardMeta}>
                      <span>{card.holder}</span>
                      <span>Expires {card.expiry}</span>
                    </div>
                    <div className={styles.profileCardActions}>
                      <button
                        type="button"
                        className={styles.profileActionBtn}
                        onClick={() => startEdit(card)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={styles.btnDangerLink}
                        onClick={() => handleDelete(card.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const { hydrated, orders, savedAddresses, savedCards } = useStore();
  const [activeTab, setActiveTab] = useState('orders');

  const handleTabKeyDown = (event, index) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else nextIndex = TABS.length - 1;
    const nextTab = TABS[nextIndex];
    setActiveTab(nextTab.id);
    requestAnimationFrame(() => {
      document.getElementById(`profile-tab-${nextTab.id}`)?.focus();
    });
  };

  return (
    <div className={styles.pageWrap}>
      <div className={styles.sectionHeader}>
        <div>
          <h1 className={styles.pageTitle}>Your Profile</h1>
          <p className={styles.pageSub}>
            View previous orders, manage delivery addresses and edit saved cards.
          </p>
        </div>
        <Link href="/catalogue" className={styles.btnSecondary}>
          ← Continue Shopping
        </Link>
      </div>

      <div className={`${styles.surfaceCard} ${styles.profileHeaderCard}`}>
        <div className={styles.profileAvatar} aria-hidden="true">
          U
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className={styles.profileGreeting}>Ujjaldeep</div>
          <div className={styles.profileMeta}>GOLD member · 2,230 points</div>
        </div>
        <div className={styles.profileStats}>
          <div>
            <strong>{hydrated ? orders.length : '—'}</strong>
            <span>Orders</span>
          </div>
          <div>
            <strong>{hydrated ? savedAddresses.length : '—'}</strong>
            <span>Addresses</span>
          </div>
          <div>
            <strong>{hydrated ? savedCards.length : '—'}</strong>
            <span>Cards</span>
          </div>
        </div>
      </div>

      <div className={styles.profileTabs} role="tablist" aria-label="Profile sections">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            id={`profile-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`profile-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            className={styles.profileTab}
            data-active={activeTab === tab.id}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!hydrated ? (
        <div className={`${styles.surfaceCard} ${styles.successLoading}`}>
          Loading profile…
        </div>
      ) : (
        <div
          id={`profile-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`profile-tab-${activeTab}`}
        >
          {activeTab === 'orders' && <OrdersPanel />}
          {activeTab === 'addresses' && <AddressesPanel />}
          {activeTab === 'cards' && <CardsPanel />}
        </div>
      )}
    </div>
  );
}
