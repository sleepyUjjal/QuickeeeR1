import { NextResponse } from 'next/server';
import { COUPONS } from '@/data/coupons';

export async function GET() {
  return NextResponse.json({ coupons: COUPONS });
}
