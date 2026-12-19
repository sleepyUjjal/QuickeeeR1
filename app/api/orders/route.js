import { NextResponse } from 'next/server';
import { VARIANTS } from '@/data/products';
import { COUPONS } from '@/data/coupons';
import { calculateBagSummary, COD_MAX_AMOUNT } from '@/lib/pricing';
import { formatINR } from '@/lib/format';

export async function POST(request) {
  try {
    const body = await request.json();
    const items = Array.isArray(body?.items) ? body.items : [];
    const address = body?.address;
    const paymentMethod = body?.paymentMethod;
    const paymentDetails = body?.paymentDetails || {};
    const couponCode = body?.couponCode
      ? String(body.couponCode).trim().toUpperCase()
      : null;
    const deliverySlot =
      typeof body?.deliverySlot === 'string' ? body.deliverySlot.slice(0, 80) : null;
    const deliverySlotId =
      typeof body?.deliverySlotId === 'string' ? body.deliverySlotId : null;

    if (items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Your bag is empty.' },
        { status: 400 }
      );
    }

    if (!address || !address.line1 || !address.city || !address.pincode) {
      return NextResponse.json(
        { success: false, error: 'Please select a valid delivery address.' },
        { status: 400 }
      );
    }

    const appliedCoupon = couponCode
      ? COUPONS.find((c) => c.code.toUpperCase() === couponCode) || null
      : null;

    const summary = calculateBagSummary(items, VARIANTS, appliedCoupon, deliverySlotId);

    if (paymentMethod === 'cod' && summary.amountPayable >= COD_MAX_AMOUNT) {
      return NextResponse.json(
        {
          success: false,
          error: `Cash on Delivery is only available for orders under ${formatINR(COD_MAX_AMOUNT)}.`,
        },
        { status: 400 }
      );
    }

    if (
      paymentMethod === 'upi' &&
      String(paymentDetails.upiId || '').trim().toLowerCase() === 'fail@upi'
    ) {
      return NextResponse.json(
        {
          success: false,
          code: 'PAYMENT_FAILED',
          error: 'UPI transaction declined (mock fail@upi). Please retry or choose another method.',
        },
        { status: 402 }
      );
    }

    const byId = new Map(VARIANTS.map((p) => [p.id, p]));
    const orderItems = items
      .map((item) => {
        const product = byId.get(item.productId);
        if (!product) return null;
        return {
          productId: product.id,
          name: product.name,
          colourway: product.colourway,
          size: item.size,
          qty: Math.max(1, Number(item.qty) || 1),
          price: product.price,
          mrp: product.mrp,
        };
      })
      .filter(Boolean);

    if (orderItems.length === 0) {
      return NextResponse.json(
        { success: false, error: 'One or more items in your bag are no longer available.' },
        { status: 400 }
      );
    }

    const paymentMethodLabels = {
      upi: paymentDetails.upiApp
        ? `UPI (${paymentDetails.upiApp})`
        : `UPI (${paymentDetails.upiId || 'Verified'})`,
      card: `${paymentDetails.brand || 'Card'} •••• ${String(
        paymentDetails.last4 || '4242'
      )}`,
      netbanking: `Net Banking (${paymentDetails.bank || 'Bank'})`,
      cod: 'Cash on Delivery',
    };

    const now = new Date();
    const eta = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);

    return NextResponse.json(
      {
        success: true,
        orderId: `QD-${now.getFullYear()}-${randomSuffix}`,
        createdAt: now.toISOString(),
        estimatedDelivery: eta.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
        paymentMethodLabel: paymentMethodLabels[paymentMethod] || 'Online Payment',
        deliverySlot: deliverySlot || null,
        address,
        items: orderItems,
        summary,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'Could not place order. Please try again.' },
      { status: 500 }
    );
  }
}
