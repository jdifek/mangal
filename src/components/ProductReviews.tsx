import { useEffect, useState } from 'react';
import { fetchReviews, submitReview } from '@/api';
import type { Review } from '@/api';
import type { Product } from '@/data/types';

export function ProductReviews({ product }: { product: Product }) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchReviews(product.slug).then((data) => {
      if (!cancelled) setReviews(data);
    });
    return () => {
      cancelled = true;
    };
  }, [product.slug]);

  const seed = product.reviewsMeta;
  const serverReviews = reviews ?? [];
  const avg =
    serverReviews.length > 0
      ? serverReviews.reduce((s, r) => s + r.rating, 0) / serverReviews.length
      : seed.rating;
  const display = serverReviews.length > 0 ? serverReviews : [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-semibold">{avg.toFixed(1)}</span>
          <Stars value={Math.round(avg)} />
          <span className="text-sm" style={{ color: 'var(--c-muted)' }}>
            {display.length > 0 ? `${display.length} відгуків` : `оцінок: ${seed.count}`}
          </span>
        </div>
        <button type="button" className="btn-secondary !py-2 !px-4 text-sm" onClick={() => setFormOpen((v) => !v)}>
          {formOpen ? 'Скасувати' : 'Залишити відгук'}
        </button>
      </div>

      {formOpen && (
        <ReviewForm
          product={product}
          onSubmitted={(r) => {
            setReviews((prev) => [r, ...(prev ?? [])]);
            setFormOpen(false);
          }}
        />
      )}

      <div className="space-y-4 mt-4">
        {display.map((r) => (
          <div key={r.id} className="border-b pb-4 last:border-b-0" style={{ borderColor: 'var(--c-border)' }}>
            <div className="flex items-center justify-between gap-3 mb-1">
              <span className="font-medium">{r.name}</span>
              <Stars value={r.rating} small />
            </div>
            <p className="text-[15px]" style={{ color: '#3d3a34' }}>{r.text}</p>
          </div>
        ))}
        {display.length === 0 && (
          <p className="text-[15px]" style={{ color: 'var(--c-muted)' }}>
            Відгуків поки немає — станьте першим, хто залишить відгук про цей товар.
          </p>
        )}
      </div>
    </div>
  );
}

function Stars({ value, small = false }: { value: number; small?: boolean }) {
  const size = small ? 14 : 18;
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} з 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} fill={i <= value ? '#f59e0b' : '#d6cfc2'}>
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  );
}

function ReviewForm({ product, onSubmitted }: { product: Product; onSubmitted: (r: Review) => void }) {
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !text.trim()) {
      setError("Заповніть ім'я та текст відгуку");
      return;
    }
    setSending(true);
    try {
      await submitReview(product, name.trim(), rating, text.trim());
      onSubmitted({
        id: `local-${Date.now()}`,
        product_slug: product.slug,
        name: name.trim(),
        rating,
        text: text.trim(),
        created_at: new Date().toISOString(),
      });
    } catch {
      setError('Не вдалося надіслати відгук. Спробуйте ще раз.');
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="card p-5 space-y-3 mb-2">
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="Ваше ім'я *" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex items-center gap-2">
          <span className="text-sm" style={{ color: 'var(--c-muted)' }}>Оцінка:</span>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setRating(i)}
              aria-label={`Оцінка ${i}`}
              className="p-0.5"
            >
              <svg viewBox="0 0 24 24" width={22} height={22} fill={i <= rating ? '#f59e0b' : '#d6cfc2'}>
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <textarea
        className="input min-h-[90px]"
        placeholder="Текст відгуку *"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {error && <p className="field-error">{error}</p>}
      <button type="submit" className="btn-primary" disabled={sending}>
        {sending ? 'Надсилаємо…' : 'Надіслати відгук'}
      </button>
    </form>
  );
}
