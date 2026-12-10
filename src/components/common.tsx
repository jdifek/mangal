import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '@/data/types';
import { formatPrice } from '@/data/content';
import { useCart } from '@/cart';
import { useI18n } from '@/i18n-context';

export function ProductCard({ product, hideBadge = false }: { product: Product; hideBadge?: boolean }) {
  const { add } = useCart();
  const { lang } = useI18n();
  const ru = lang === 'ru';
  const href = `/product/${product.slug}/`;

  return (
    <article className="card card-hover overflow-hidden flex flex-col h-full min-w-0">
      <Link to={href} className="relative block aspect-[4/3] overflow-hidden" style={{ backgroundColor: '#efe9df' }}>
        <img
          src={product.images[0]}
          alt={product.title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
        />
        {/* Бейдж поверх фото: не отнимает ширину у названия */}
        {!hideBadge && product.recommended != null && (
          <span className="badge-recommended absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate text-[10px] sm:text-[11px] font-semibold px-2 py-1 rounded-md">
            {ru ? 'Рекомендуем' : 'Рекомендовано'}
          </span>
        )}
      </Link>

      <div className="p-3 sm:p-4 flex flex-col gap-2 grow">
        <Link
          to={href}
          className="line-clamp-3 break-words text-sm sm:text-[15px] leading-snug hover:text-[#c2410c] transition-colors"
        >
          {product.title}
        </Link>
        <p className="line-clamp-2 text-xs sm:text-sm" style={{ color: 'var(--c-muted)' }}>{product.short}</p>

        {/* Цена всегда над кнопкой: карточка одинакова при любой ширине */}
        <div className="mt-auto pt-2 flex flex-col gap-2">
          <div className="whitespace-nowrap">
            {product.oldPrice ? (
              <div className="text-xs sm:text-sm line-through" style={{ color: 'var(--c-muted)' }}>
                {formatPrice(product.oldPrice, lang)}
              </div>
            ) : null}
            <div className="text-base sm:text-lg font-semibold">{formatPrice(product.price, lang)}</div>
          </div>
          <button
            type="button"
            className="btn-primary w-full inline-flex items-center justify-center whitespace-nowrap !px-3 !py-2.5 text-sm"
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
            {ru ? 'В корзину' : 'До кошика'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  const { lang } = useI18n();
  if (products.length === 0) {
    return <p style={{ color: 'var(--c-muted)' }}>{lang === 'ru' ? 'Товары не найдены.' : 'Товари не знайдено.'}</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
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
    <Link to={href} className="card card-hover overflow-hidden group flex flex-col min-w-0">
      <div className="aspect-[16/10] overflow-hidden" style={{ backgroundColor: '#efe9df' }}>
        <img src={image} alt={title} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
      </div>
      <div className="p-3 sm:p-4">
        <h3 className="text-base sm:text-lg break-words">{title}</h3>
        {description && <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--c-muted)' }}>{description}</p>}
      </div>
    </Link>
  );
}

export function SectionTitle({ children, extra }: { children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-4 sm:mb-6">
      <h2 className="text-2xl md:text-3xl">{children}</h2>
      {extra}
    </div>
  );
}

export function QtyStepper({ qty, onChange }: { qty: number; onChange: (n: number) => void }) {
  const { lang } = useI18n();
  const ru = lang === 'ru';
  return (
    <div className="inline-flex items-center border rounded-lg overflow-hidden" style={{ borderColor: 'var(--c-border)' }}>
      <button type="button" className="w-10 h-10 flex items-center justify-center hover:bg-black/5" onClick={() => onChange(qty - 1)} aria-label={ru ? 'Уменьшить' : 'Зменшити'}>−</button>
      <span className="w-10 text-center text-[15px]">{qty}</span>
      <button type="button" className="w-10 h-10 flex items-center justify-center hover:bg-black/5" onClick={() => onChange(qty + 1)} aria-label={ru ? 'Увеличить' : 'Збільшити'}>+</button>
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