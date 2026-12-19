'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/lib/format';
import { downloadReceiptPdf } from '@/lib/receiptPdf';
import styles from '@/components/screens/screens.module.css';

function formatTimestamp(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function SuccessPage() {
  const router = useRouter();
  const { hydrated, lastOrder, clearBagAfterOrder } = useStore();
  const [failed, setFailed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  useEffect(() => {
    setMounted(true);
    setFailed(new URLSearchParams(window.location.search).get('status') === 'failed');
  }, []);

  const order = lastOrder;
  const summary = order?.summary;
  const itemCount = useMemo(
    () => (order?.items || []).reduce((count, item) => count + item.qty, 0),
    [order?.items]
  );

  const downloadReceipt = async () => {
    if (!order || failed || downloading) return;
    setDownloading(true);
    setReceiptError('');
    try {
      await downloadReceiptPdf(order);
    } catch {
      setReceiptError('Could not generate the receipt PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const continueShopping = () => {
    clearBagAfterOrder();
    router.push('/');
  };

  if (!hydrated) {
    return (
      <div className={styles.pageWrap}>
        <div className={`${styles.surfaceCard} ${styles.successLoading}`}>Loading order status…</div>
      </div>
    );
  }

  if (failed) {
    return (
      <div className={styles.pageWrap}>
        <section className={`${styles.surfaceCard} ${styles.resultCard} ${styles.failureCard}`}>
          <div className={styles.failureMark} aria-hidden="true">!</div>
          <p className={styles.resultEyebrow}>PAYMENT NOT COMPLETED</p>
          <h1 className={styles.resultTitle}>That payment didn’t go through.</h1>
          <p className={styles.resultLead}>
            Your bag is safe. The UPI transaction was declined for the mock account <code>fail@upi</code>.
          </p>

          <div className={styles.failureDetails}>
            <div>
              <span>Amount attempted</span>
              <strong>{formatINR(order?.amountPayable)}</strong>
            </div>
            <div>
              <span>Payment method</span>
              <strong>{order?.paymentMethodLabel || 'UPI'}</strong>
            </div>
          </div>

          <div className={styles.resultActions}>
            <Link href="/checkout" className={styles.btnPrimary}>Retry payment</Link>
            <Link href="/checkout" className={styles.btnSecondary}>Switch method</Link>
          </div>
        </section>
      </div>
    );
  }

  if (!order?.orderId) {
    return (
      <div className={styles.pageWrap}>
        <section className={`${styles.surfaceCard} ${styles.emptyState}`}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: 'var(--q-slate)' }}>
            No recent order found
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--q-slate)', opacity: 0.75 }}>
            Place an order to see its confirmation and receipt here.
          </p>
          <Link href="/" className={styles.btnPrimary}>Continue shopping</Link>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.pageWrap}>
      <section className={`${styles.surfaceCard} ${styles.resultCard}`}>
        <div className={styles.successMark} aria-hidden="true">
          <svg viewBox="0 0 48 48" role="presentation"><path d="m12 25 8 8 16-18" /></svg>
        </div>
        <p className={styles.resultEyebrow}>ORDER CONFIRMED</p>
        <h1 className={styles.resultTitle}>Your next run is on its way.</h1>
        <p className={styles.resultLead}>Thanks for choosing Aero Drift. We’ve saved the details below for you.</p>

        <div className={styles.orderMetaGrid}>
          <div><span>Order ID</span><strong>{order.orderId}</strong></div>
          <div><span>Amount paid</span><strong>{formatINR(summary?.amountPayable)}</strong></div>
          <div><span>Payment method</span><strong>{order.paymentMethodLabel}</strong></div>
          <div><span>Placed on</span><strong>{mounted ? formatTimestamp(order.createdAt) : '—'}</strong></div>
        </div>

        <div className={styles.deliveryBanner}>
          <span className={styles.deliveryDot} aria-hidden="true" />
          <div>
            <span>{order.deliverySlot ? 'Delivery slot' : 'Estimated delivery'}</span>
            <strong>{order.deliverySlot || order.estimatedDelivery}</strong>
          </div>
        </div>
      </section>

      <div className={styles.twoCol}>
        <section className={`${styles.surfaceCard} ${styles.panelCard}`} aria-labelledby="items-heading">
          <div className={styles.panelHeader}>
            <h2 id="items-heading" className={styles.panelTitle}>Items in your order</h2>
            <span className={styles.orderCount}>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
          </div>
          <div className={styles.receiptItems}>
            {(order.items || []).map((item) => (
              <div className={styles.receiptItem} key={`${item.productId}-${item.size}`}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.colourway} · {item.size} · Qty {item.qty}</span>
                </div>
                <strong>{formatINR(item.price * item.qty)}</strong>
              </div>
            ))}
          </div>
        </section>

        <aside className={`${styles.surfaceCard} ${styles.receiptSummary}`} aria-label="Payment summary">
          <h2 className={styles.panelTitle}>Payment summary</h2>
          <div className={styles.summaryRow}><span>Total MRP</span><span>{formatINR(summary?.totalMrp)}</span></div>
          <div className={styles.summaryRow}><span>Savings</span><span className={styles.savingsValue}>−{formatINR(summary?.totalSavings)}</span></div>
          <div className={styles.summaryRow}><span>Delivery</span><span>{summary?.deliveryFee ? formatINR(summary.deliveryFee) : 'FREE'}</span></div>
          {summary?.slotSurcharge > 0 && (
            <div className={styles.summaryRow}>
              <span>{summary.slotTierLabel || 'Slot'} delivery</span>
              <span>{formatINR(summary.slotSurcharge)}</span>
            </div>
          )}
          <div className={`${styles.summaryRow} ${styles.summaryTotal}`}><span>Amount paid</span><span>{formatINR(summary?.amountPayable)}</span></div>
        </aside>
      </div>

      {receiptError && (
        <p className={styles.fieldError} role="alert" style={{ textAlign: 'center', marginTop: 16 }}>
          {receiptError}
        </p>
      )}

      <div className={styles.resultActions}>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={downloadReceipt}
          disabled={downloading}
          aria-busy={downloading}
        >
          {downloading ? 'Preparing PDF…' : '↓ Download Receipt (PDF)'}
        </button>
        <button type="button" className={styles.btnPrimary} onClick={continueShopping}>Continue shopping</button>
      </div>
    </div>
  );
}
