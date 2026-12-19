import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  COOKIE_NAME,
  decodeStoreCookie,
  encodeStoreCookie,
} from '@/lib/session';

function cleanText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function sanitizeAddress(address) {
  if (!address || typeof address !== 'object') return null;
  const name = cleanText(address.name, 80);
  const line1 = cleanText(address.line1, 180);
  const city = cleanText(address.city, 80);
  const pincode = cleanText(address.pincode, 10);
  if (!name || !line1 || !city || !pincode) return null;
  return {
    id: cleanText(address.id, 60) || `addr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    phone: cleanText(address.phone, 15),
    line1,
    city,
    state: cleanText(address.state, 60) || 'India',
    pincode,
    tag: cleanText(address.tag, 20) || 'Home',
  };
}

function sanitizeCard(card) {
  if (!card || typeof card !== 'object') return null;
  const brand = cleanText(card.brand, 24);
  const last4 = cleanText(card.last4, 4).replace(/\D/g, '');
  const holder = cleanText(card.holder, 80).toUpperCase();
  const expiry = cleanText(card.expiry, 5);
  if (!brand || last4.length !== 4 || !holder || !expiry) return null;
  return {
    id: cleanText(card.id, 60) || `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    brand,
    last4,
    holder,
    expiry,
  };
}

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
      addresses: Array.isArray(body?.addresses)
        ? body.addresses.slice(0, 5).map(sanitizeAddress).filter(Boolean)
        : [],
      cards: Array.isArray(body?.cards)
        ? body.cards.slice(0, 6).map(sanitizeCard).filter(Boolean)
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
