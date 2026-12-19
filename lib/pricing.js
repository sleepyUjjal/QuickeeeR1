import { formatINR } from './format';
import { getDeliverySlot, getSlotTier } from './deliverySlots';

export const FREE_DELIVERY_THRESHOLD = 5000;
export const DELIVERY_FEE = 49;
export const COD_MAX_AMOUNT = 5000;

export function isCouponExpired(coupon, now = new Date()) {
  if (!coupon?.expiry) return false;
  const expiryEnd = new Date(`${coupon.expiry}T23:59:59`);
  return now > expiryEnd;
}

export function evaluateCoupon(coupon, subtotal, now = new Date()) {
  if (!coupon) {
    return { eligible: false, discount: 0, reason: 'Coupon not found.' };
  }
  if (isCouponExpired(coupon, now)) {
    return { eligible: false, discount: 0, reason: `Expired on ${coupon.expiry}.` };
  }
  if (subtotal <= 0) {
    return { eligible: false, discount: 0, reason: 'Add items to your bag first.' };
  }
  if (subtotal < coupon.minOrder) {
    const diff = coupon.minOrder - subtotal;
    return {
      eligible: false,
      discount: 0,
      reason: `Add ${formatINR(diff)} more to unlock`,
    };
  }

  let rawDiscount = 0;
  if (coupon.type === 'flat') {
    rawDiscount = coupon.value;
  } else if (coupon.type === 'percent') {
    rawDiscount = Math.round((subtotal * coupon.value) / 100);
  }
  const discount = Math.min(rawDiscount, coupon.maxDiscount ?? rawDiscount, subtotal);

  return { eligible: true, discount, reason: '' };
}

export function findBestCoupon(coupons, subtotal, now = new Date()) {
  let best = null;
  let bestDiscount = 0;
  for (const coupon of coupons) {
    const { eligible, discount } = evaluateCoupon(coupon, subtotal, now);
    if (eligible && discount > bestDiscount) {
      bestDiscount = discount;
      best = coupon;
    }
  }
  return best ? { coupon: best, discount: bestDiscount } : null;
}

export function calculateBagSummary(
  bagItems,
  products,
  appliedCoupon = null,
  deliverySlotId = null
) {
  const byId = new Map(products.map((p) => [p.id, p]));

  let totalMrp = 0;
  let subtotal = 0;
  let itemCount = 0;

  for (const item of bagItems || []) {
    const product = byId.get(item.productId);
    if (!product) continue;
    const qty = Math.max(1, Number(item.qty) || 1);
    totalMrp += product.mrp * qty;
    subtotal += product.price * qty;
    itemCount += qty;
  }

  const productDiscount = Math.max(0, totalMrp - subtotal);

  let couponDiscount = 0;
  let validCoupon = null;
  if (appliedCoupon && subtotal > 0) {
    const res = evaluateCoupon(appliedCoupon, subtotal);
    if (res.eligible) {
      couponDiscount = res.discount;
      validCoupon = appliedCoupon;
    }
  }

  const afterCoupon = Math.max(0, subtotal - couponDiscount);
  const deliveryFee =
    subtotal === 0 ? 0 : subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const amountForFreeDelivery =
    subtotal === 0
      ? FREE_DELIVERY_THRESHOLD
      : Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const slot = getDeliverySlot(deliverySlotId);
  const slotTier = getSlotTier(deliverySlotId);
  const slotSurcharge = subtotal === 0 ? 0 : slotTier?.surcharge ?? 0;

  const amountPayable = afterCoupon + deliveryFee + slotSurcharge;
  const totalSavings = productDiscount + couponDiscount;

  return {
    itemCount,
    totalMrp,
    subtotal,
    productDiscount,
    couponDiscount,
    totalSavings,
    deliveryFee,
    slotId: slot?.id || null,
    slotTierLabel: slotTier?.label || null,
    slotSurcharge,
    amountForFreeDelivery,
    amountPayable,
    appliedCoupon: validCoupon,
  };
}
