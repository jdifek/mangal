import type { Product } from '@/data/types';

export type OrderPayload = {
  items: { title: string; qty: number; price: number; engraving?: string }[];
  total: number;
  fullName: string;
  phone: string;
  city: string;
  warehouse: string;
  comment?: string;
};

export type OrderResult = {
  ok: boolean;
  orderNumber?: string;
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

async function supabaseInsert(table: string, body: unknown): Promise<Response> {
  return fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Prefer: 'return=representation',
    },
    body: JSON.stringify(body),
  });
}

export async function submitOrder(payload: OrderPayload): Promise<OrderResult> {
  const orderNumber = `BORO-${Date.now().toString(36).toUpperCase()}`;
  const res = await supabaseInsert('orders', {
    order_number: orderNumber,
    full_name: payload.fullName,
    phone: payload.phone,
    city: payload.city,
    warehouse: payload.warehouse,
    comment: payload.comment || null,
    items: payload.items,
    total: payload.total,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Order failed: ${res.status} ${text.slice(0, 200)}`);
  }
  return { ok: true, orderNumber };
}

export type Review = {
  id: string;
  product_slug: string;
  name: string;
  rating: number;
  text: string;
  created_at: string;
};

export async function fetchReviews(productSlug: string): Promise<Review[]> {
  const url = `${SUPABASE_URL}/rest/v1/reviews?product_slug=eq.${encodeURIComponent(productSlug)}&select=*&order=created_at.desc`;
  const res = await fetch(url, {
    headers: { apikey: SUPABASE_ANON_KEY, Accept: 'application/json' },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function submitReview(product: Product, name: string, rating: number, text: string): Promise<void> {
  const res = await supabaseInsert('reviews', {
    product_slug: product.slug,
    name,
    rating,
    text,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Review failed: ${res.status} ${body.slice(0, 200)}`);
  }
}
