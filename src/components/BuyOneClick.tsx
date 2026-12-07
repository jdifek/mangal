import { useState } from 'react';
import type { Product } from '@/data/types';
import { submitOrder } from '@/api';

export function BuyOneClick({ product, qty }: { product: Product; qty: number }) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!phone.trim()) {
      setError('Вкажіть номер телефону');
      return;
    }
    setSending(true);
    try {
      await submitOrder({
        items: [{ title: product.title, qty, price: product.price }],
        total: product.price * qty,
        fullName: 'Купить в 1 клік',
        phone: phone.trim(),
        city: '—',
        warehouse: '—',
        comment: 'Купити в один клік — менеджер передзвонить',
      });
      setDone(true);
    } catch {
      setError('Не вдалося надіслати. Спробуйте ще раз або зателефонуйте нам.');
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-lg p-4 text-[15px]" style={{ backgroundColor: 'rgba(21,128,61,0.10)', color: 'var(--c-success)' }}>
        Дякуємо! Ми передзвонимо вам для підтвердження замовлення.
      </div>
    );
  }

  return (
    <div className="rounded-lg p-4" style={{ backgroundColor: 'var(--c-primary-soft)' }}>
      <h3 className="font-medium mb-1">Купити в один клік</h3>
      <p className="text-sm mb-3" style={{ color: 'var(--c-muted)' }}>Введіть номер телефону — ми передзвонимо та оформимо замовлення.</p>
      <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
        <input
          className={`input ${error && !phone.trim() ? 'input-error' : ''}`}
          placeholder="0__ ___ __ __"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <button type="submit" className="btn-primary whitespace-nowrap" disabled={sending}>
          {sending ? 'Надсилаємо…' : 'Замовити'}
        </button>
      </form>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
