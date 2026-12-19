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
    list = list.filter((p) => p.minPrice <= maxPrice);
  }

  if (q) {
    list = list.filter((p) => {
      const terms = [
        p.name,
        p.brand,
        p.category,
        p.tagline,
        ...p.colourways.flatMap((v) => [v.name, v.colourway, v.tagline]),
      ];
      return terms.some((term) => String(term).toLowerCase().includes(q));
    });
  }

  if (sort === 'price-asc') {
    list.sort((a, b) => a.minPrice - b.minPrice);
  } else if (sort === 'price-desc') {
    list.sort((a, b) => b.maxPrice - a.maxPrice);
  } else if (sort === 'discount-desc') {
    list.sort((a, b) => b.maxDiscountPct - a.maxDiscountPct);
  }

  return NextResponse.json({
    products: list,
    total: list.length,
  });
}
