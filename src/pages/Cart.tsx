import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart, fmtPrice } from '@/cart';
import { useI18n, langPath } from '@/i18n-context';
import { usePageMeta } from '@/components/Seo';
import { Section } from '@/components/ui';
import { QtyStepper, FieldError } from '@/components/common';
import { submitOrder } from '@/api';

type FormState = {
  fullName: string;
  phone: string;
  city: string;
  warehouse: string;
  comment: string;
};

const initial: FormState = { fullName: '', phone: '', city: '', warehouse: '', comment: '' };

export function CartPage() {
  usePageMeta({
    title: 'Кошик та оформлення замовлення — BORO',
    description: 'Оформлення замовлення: накладений платіж (оплата при отриманні), доставка Новою Поштою по всій Україні.',
    canonicalPath: '/cart/',
  });

  const { items, total, setQty, remove, clear } = useCart();
  const { t } = useI18n();
  const [form, setForm] = useState<FormState>(initial);
  const [engraving, setEngraving] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [autoFocusField, setAutoFocusField] = useState<keyof FormState | null>(null);
  const [sending, setSending] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState('');

  const set = (k: keyof FormState, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<keyof FormState, string>> = {};
    if (!form.fullName.trim()) e.fullName = t.errFullName;
    if (!form.phone.trim()) e.phone = t.errPhone;
    else if (form.phone.replace(/\D/g, '').length < 9) e.phone = t.errPhoneInvalid;
    if (!form.city.trim()) e.city = t.errCity;
    if (!form.warehouse.trim()) e.warehouse = t.errWarehouse;
    setErrors(e);
    if (Object.keys(e).length > 0) {
      setAutoFocusField((Object.keys(e) as (keyof FormState)[])[0]);
      return false;
    }
    return true;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitError('');
    if (items.length === 0) return;
    if (!validate()) return;
    setSending(true);
    try {
      const res = await submitOrder({
        items: items.map((i) => ({ title: i.title, qty: i.qty, price: i.price })),
        total,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        warehouse: form.warehouse.trim(),
        comment: [form.comment.trim(), engraving.trim() ? `${t.engravingInOrder}: ${engraving.trim()}` : ''].filter(Boolean).join('. ') || undefined,
      });
      setOrderNumber(res.orderNumber ?? null);
      clear();
    } catch {
      setSubmitError(t.errSubmit);
    } finally {
      setSending(false);
    }
  };

  if (orderNumber) {
    return (
      <Section className="!pt-14">
        <div className="container-p max-w-xl text-center">
          <div className="mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: 'rgba(21,128,61,0.12)', color: 'var(--c-success)' }}>
            <svg viewBox="0 0 24 24" width={28} height={28} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          </div>
          <h1 className="text-3xl mb-3">{t.orderAccepted}</h1>
          <p className="text-lg mb-2" style={{ color: 'var(--c-muted)' }}>
            {t.orderNumber}: <strong>{orderNumber}</strong>
          </p>
          <p className="mb-6" style={{ color: 'var(--c-muted)' }}>{t.managerWillCall}</p>
          <Link to="/" className="btn-primary">{t.backHome}</Link>
        </div>
      </Section>
    );
  }

  if (items.length === 0) {
    return (
      <Section className="!pt-14 text-center">
        <div className="container-p">
          <h1 className="text-3xl mb-4">{t.cartEmpty}</h1>
          <p className="mb-6" style={{ color: 'var(--c-muted)' }}>{t.cartEmptyDesc}</p>
          <Link to="/catalog/" className="btn-primary">{t.goToCatalog}</Link>
        </div>
      </Section>
    );
  }

  return (
    <Section className="!pt-8">
      <div className="container-p">
        <h1 className="text-3xl md:text-4xl mb-8">{t.checkout}</h1>
        <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1.2fr_1fr] items-start">
          <div className="space-y-6">
            <div className="card p-5 md:p-6">
              <h2 className="text-xl mb-4">1. {t.stepItems}</h2>
              <div className="space-y-4">
                {items.map((i) => (
                  <div key={i.productId} className="flex gap-3 items-start">
                    <img src={i.image} alt={i.title} className="w-20 h-20 rounded-lg object-cover shrink-0" />
                    <div className="grow">
                      <div className="text-[15px] leading-snug mb-1">{i.title}</div>
                      <div className="text-sm mb-2" style={{ color: 'var(--c-muted)' }}>{fmtPrice(i.price)} / {t.perPiece}</div>
                      <QtyStepper qty={i.qty} onChange={(n) => setQty(i.productId, n)} />
                    </div>
                    <div className="text-right">
                      <div className="font-semibold whitespace-nowrap">{fmtPrice(i.price * i.qty)}</div>
                      <button type="button" className="text-sm mt-1 hover:text-[#dc2626]" style={{ color: 'var(--c-muted)' }} onClick={() => remove(i.productId)}>
                        {t.remove}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-5 md:p-6">
              <h2 className="text-xl mb-2">2. {t.stepEngraving}</h2>
              <p className="text-sm mb-3" style={{ color: 'var(--c-muted)' }}>{t.engravingHint}</p>
              <textarea
                className="input min-h-[80px]"
                placeholder={t.engravingPlaceholder}
                value={engraving}
                onChange={(e) => setEngraving(e.target.value)}
              />
            </div>

            <div className="card p-5 md:p-6">
              <h2 className="text-xl mb-4">3. {t.stepCustomer}</h2>
              <div className="space-y-4">
                <ValidatedField
                  id="fullName" label={t.fullName} value={form.fullName}
                  onChange={(v) => set('fullName', v)} error={errors.fullName}
                  autoFocusOnError={autoFocusField === 'fullName'}
                  placeholder={t.fullNamePlaceholder}
                />
                <ValidatedField
                  id="phone" label={t.phone} value={form.phone}
                  onChange={(v) => set('phone', v)} error={errors.phone}
                  autoFocusOnError={autoFocusField === 'phone'}
                  placeholder={t.phonePlaceholder} inputMode="tel"
                />
                <ValidatedField
                  id="city" label={t.city} value={form.city}
                  onChange={(v) => set('city', v)} error={errors.city}
                  autoFocusOnError={autoFocusField === 'city'}
                  placeholder={t.cityPlaceholder}
                />
                <ValidatedField
                  id="warehouse" label={t.warehouse} value={form.warehouse}
                  onChange={(v) => set('warehouse', v)} error={errors.warehouse}
                  autoFocusOnError={autoFocusField === 'warehouse'}
                  placeholder={t.warehousePlaceholder}
                />
                <div>
                  <label htmlFor="comment" className="block text-sm font-medium mb-1">{t.comment}</label>
                  <textarea id="comment" className="input min-h-[70px]" value={form.comment} onChange={(e) => set('comment', e.target.value)} placeholder={t.commentPlaceholder} />
                </div>
              </div>
            </div>
          </div>

          <div className="card p-5 md:p-6 lg:sticky lg:top-24">
            <h2 className="text-xl mb-4">4. {t.stepPayment}</h2>
            <div className="rounded-lg p-4 mb-4" style={{ backgroundColor: 'var(--c-primary-soft)' }}>
              <div className="font-medium mb-1">{t.codTitle}</div>
              <p className="text-sm" style={{ color: 'var(--c-muted)' }}>{t.codDesc}</p>
            </div>
            <div className="flex justify-between mb-2 text-[15px]">
              <span style={{ color: 'var(--c-muted)' }}>{t.sum}</span>
              <span>{fmtPrice(total)}</span>
            </div>
            <div className="flex justify-between mb-4 text-lg font-semibold">
              <span>{t.total}</span>
              <span>{fmtPrice(total)}</span>
            </div>
            {submitError && <p className="field-error mb-3">{submitError}</p>}
            <button type="submit" className="btn-primary w-full" disabled={sending}>
              {sending ? t.sending : t.placeOrder}
            </button>
            <p className="text-xs mt-3" style={{ color: 'var(--c-muted)' }}>{t.weightNote}</p>
          </div>
        </form>
      </div>
    </Section>
  );
}

function ValidatedField({ id, label, value, onChange, error, autoFocusOnError, placeholder, inputMode }: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoFocusOnError?: boolean;
  placeholder?: string;
  inputMode?: 'tel' | 'text';
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1">{label}</label>
      <input
        id={id}
        className={`input ${error ? 'input-error' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        ref={(el) => {
          if (autoFocusOnError && el && document.activeElement !== el) el.focus();
        }}
      />
      <FieldError msg={error} />
    </div>
  );
}
