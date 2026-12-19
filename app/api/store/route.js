import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  COOKIE_NAME,
  decodeStoreCookie,
  encodeStoreCookie,
} from '@/lib/session';

export async function GET() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  const state = decodeStoreCookie(raw);
  return NextResponse.json({ state: state || null });
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const safeState = {
      bag: Array.isArray(body?.bag) ? body.bag.slice(0, 24) : [],
      wishlist: Array.isArray(body?.wishlist) ? body.wishlist.slice(0, 24) : [],
      appliedCouponCode:
        typeof body?.appliedCouponCode === 'string' ? body.appliedCouponCode : null,
      selectedAddressId:
        typeof body?.selectedAddressId === 'string' ? body.selectedAddressId : 'addr-1',
      customAddresses: Array.isArray(body?.customAddresses)
        ? body.customAddresses.slice(0, 5)
        : [],
      lastPaymentMethod:
        typeof body?.lastPaymentMethod === 'string' ? body.lastPaymentMethod : 'upi',
      lastUsedCardId:
        typeof body?.lastUsedCardId === 'string' ? body.lastUsedCardId : null,
      preferredSize:
        typeof body?.preferredSize === 'string' ? body.preferredSize : 'UK 8',
    };

    const encoded = encodeStoreCookie(safeState);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(COOKIE_NAME, encoded, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });
    return response;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
