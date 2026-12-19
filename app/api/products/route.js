import { NextResponse } from 'next/server';
import { PRODUCTS } from '@/data/products';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const sort = searchParams.get('sort') || 'featured';
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const newOnly = searchParams.get('newOnly') === 'true';
  const maxPrice = Number(searchParams.get('maxPrice')) || 0;

  let list = [...PRODUCTS];

  if (category && category !== 'All') {
    list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }

  if (newOnly) {
    list = list.filter((p) => p.isNew);
  }

  if (maxPrice > 0) {
    list = list.filter((p) => p.price <= maxPrice);
  }

  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.colourway.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q)
    );
  }

  if (sort === 'price-asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    list.sort((a, b) => b.price - a.price);
  } else if (sort === 'discount-desc') {
    list.sort((a, b) => b.discountPct - a.discountPct);
  }

  return NextResponse.json({
    products: list,
    total: list.length,
  });
}
