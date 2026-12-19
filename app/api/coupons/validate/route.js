import { NextResponse } from 'next/server';
import { COUPONS } from '@/data/coupons';
import { evaluateCoupon } from '@/lib/pricing';

export async function POST(request) {
  try {
    const body = await request.json();
    const rawCode = String(body?.code || '').trim().toUpperCase();
    const subtotal = Number(body?.subtotal) || 0;

    if (!rawCode) {
      return NextResponse.json(
        { valid: false, error: 'Please enter a coupon code.' },
        { status: 400 }
      );
    }

    const coupon = COUPONS.find((c) => c.code.toUpperCase() === rawCode);
    if (!coupon) {
      return NextResponse.json(
        { valid: false, error: `Coupon "${rawCode}" is not valid.` },
        { status: 404 }
      );
    }

    const result = evaluateCoupon(coupon, subtotal);
    if (!result.eligible) {
      return NextResponse.json(
        { valid: false, error: result.reason },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      coupon,
      discount: result.discount,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: 'Unable to validate coupon right now.' },
      { status: 400 }
    );
  }
}
