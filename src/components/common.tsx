import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '@/data/types';
import { formatPrice } from '@/data/content';
import { useCart } from '@/cart';
import { useI18n } from '@/i18n-context';

export function ProductCard({ product, hideBadge = false }: { product: Product; hideBadge?: boolean }) {
  const { add } = useCart();
  const { lang } = useI18n();
  return (
    <article className="card card-hover overflow-hidden flex flex-col">
      <Link to={`/product/${product.slug}/`} className="block aspect-[4/3] overflow-hidden" style={{ backgroundColor: '#efe9df' }}>
        <img
          src={product.images[0]}
          alt={product.title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
        />
      </Link>
      <div className="p-4 flex flex-col gap-2 grow">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/product/${product.slug}/`} className="text-[15px] leading-snug hover:text-[#c2410c] transition-colors">
            {product.title}
          </Link>
          {!hideBadge && product.recommended != null && (
            <span className="badge-recommended shrink-0 text-[11px] font-semibold px-2 py-1 rounded-md">Рекомендовано</span>
          )}
        </div>
        <p className="text-sm" style={{ color: 'var(--c-muted)' }}>{product.short}</p>
        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <div>
            {product.oldPrice && (
              <div className="text-sm line-through" style={{ color: 'var(--c-muted)' }}>{formatPrice(product.oldPrice, lang)}</div>
            )}
            <div className="text-lg font-semibold">{formatPrice(product.price, lang)}</div>
          </div>
          <button
            type="button"
            className="btn-primary !px-4 !py-2 text-sm"
            onClick={() =>
              add({
                productId: product.id,
                slug: product.slug,
                title: product.title,
                price: product.price,
                image: product.images[0],
              })
            }
          >
            До кошика
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p style={{ color: 'var(--c-muted)' }}>Товари не знайдено.</p>;
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export function CategoryCard({ href, title, image, description }: {
  href: string;
  title: string;
  image: string;
  description?: string;
}) {
  return (
    <Link to={href} className="card card-hover overflow-hidden group flex flex-col">
      <div className="aspect-[16/10] overflow-hidden" style={{ backgroundColor: '#efe9df' }}>
        <img src={image} alt={title} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
      </div>
      <div className="p-4">
        <h3 className="text-lg">{title}</h3>
        {description && <p className="text-sm mt-1" style={{ color: 'var(--c-muted)' }}>{description}</p>}
      </div>
    </Link>
  );
}

export function SectionTitle({ children, extra }: { children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <h2 className="text-2xl md:text-3xl">{children}</h2>
      {extra}
    </div>
  );
}

export function QtyStepper({ qty, onChange }: { qty: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center border rounded-lg overflow-hidden" style={{ borderColor: 'var(--c-border)' }}>
      <button type="button" className="w-9 h-9 flex items-center justify-center hover:bg-black/5" onClick={() => onChange(qty - 1)} aria-label="Зменшити">−</button>
      <span className="w-10 text-center text-[15px]">{qty}</span>
      <button type="button" className="w-9 h-9 flex items-center justify-center hover:bg-black/5" onClick={() => onChange(qty + 1)} aria-label="Збільшити">+</button>
    </div>
  );
}

export function useAutofocusRef(active: boolean) {
  const ref = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (active) ref.current?.focus();
  }, [active]);
  return ref;
}

export function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="field-error">{msg}</p>;
}

export function useStateWithReset<T>(initial: T) {
  const [value, setValue] = useState<T>(initial);
  return [value, setValue] as const;
}
