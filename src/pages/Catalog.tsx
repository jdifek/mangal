import { Link, useParams } from 'react-router-dom';
import { getCategory, getProductsByCategory, getSubcategory } from '@/data/content';
import { useI18n, langPath } from '@/i18n-context';
import { usePageMeta, BreadcrumbJsonLd } from '@/components/Seo';
import { Section } from '@/components/ui';
import { ProductCard } from '@/components/common';
import type { Category, Subcategory, Product } from '@/data/types';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'name';
type Cols = 1 | 2;

const COLS_KEY = 'boro:mobile-cols';

/**
 * Обрезка текста внутри карточки до 2 строк (…), не трогая сам ProductCard.
 * Нужен Tailwind >= 3.3 (line-clamp встроен).
 * Если описание в карточке не <p>, поправьте селектор или добавьте line-clamp-2 прямо в ProductCard.
 */
const CARD_CLAMP =
  '[&_h3]:line-clamp-2 [&_h2]:line-clamp-2 [&_p]:line-clamp-2 [&_h3]:break-words [&_p]:break-words';

export function CategoryPage() {
  const { categorySlug } = useParams<{ categorySlug: string }>();
  const { lang } = useI18n();
  const category = categorySlug ? getCategory(lang, categorySlug) : undefined;
  if (!category) return <NotFoundInline />;
  return (
    <CategoryListView
      category={category}
      allProducts={getProductsByCategory(lang, category.slug)}
      seo={{ title: category.seo.title, paragraphs: category.seo.paragraphs }}
    />
  );
}

export function SubcategoryPage() {
  const { categorySlug, subSlug } = useParams<{ categorySlug: string; subSlug: string }>();
  const { lang } = useI18n();
  const found = categorySlug && subSlug ? getSubcategory(lang, categorySlug, subSlug) : undefined;
  if (!found) return <NotFoundInline />;
  const { category, sub } = found;
  return (
    <CategoryListView
      category={category}
      activeSubSlug={sub.slug}
      allProducts={getProductsByCategory(lang, category.slug, sub.slug)}
      seo={{ title: sub.seo.title, paragraphs: sub.seo.paragraphs }}
      titleOverride={sub.heroTitle || sub.name}
    />
  );
}

/* ---------- Хлебные крошки ---------- */

function Breadcrumbs({ items }: { items: { label: string; to: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 md:mb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
      <ol
        className="flex items-center gap-1.5 text-[13px] md:text-sm overflow-x-auto whitespace-nowrap [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: 'none', color: 'var(--c-muted)' }}
      >
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={c.to} className="flex items-center gap-1.5 shrink-0">
              {i > 0 && (
                <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="opacity-60">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              )}
              {last ? (
                <span aria-current="page" className="font-semibold" style={{ color: 'var(--c-text, inherit)' }}>
                  {c.label}
                </span>
              ) : (
                <Link to={c.to} className="hover:underline underline-offset-2">
                  {c.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ---------- Свайпер «Рекомендуем» ---------- */

function RecommendedSlider({ products, title, badge, prevLabel, nextLabel }: {
  products: Product[];
  title: string;
  badge: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedUntil = useRef(0);
  const [ui, setUi] = useState({ prev: false, next: false, thumbW: 100, thumbLeft: 0, scrollable: false });

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const thumbW = Math.max(12, Math.min(100, (el.clientWidth / el.scrollWidth) * 100));
    const progress = max > 0 ? el.scrollLeft / max : 0;
    setUi({
      prev: el.scrollLeft > 4,
      next: el.scrollLeft < max - 4,
      thumbW,
      thumbLeft: progress * (100 - thumbW),
      scrollable: max > 4,
    });
  }, []);

  useEffect(() => {
    update();
    const el = trackRef.current;
    el?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [update, products.length]);

  // Мягкий автоскролл: каждые 4 c, пауза при касании/наведении, уважает reduced-motion
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const pause = (ms = 10000) => { pausedUntil.current = Date.now() + ms; };
    const onEnter = () => pause(60000);
    const onLeave = () => pause(3000);
    const onTouch = () => pause(10000);

    el.addEventListener('pointerdown', onTouch, { passive: true });
    el.addEventListener('touchstart', onTouch, { passive: true });
    el.addEventListener('wheel', onTouch, { passive: true });
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    el.addEventListener('focusin', onEnter);
    el.addEventListener('focusout', onLeave);

    const id = window.setInterval(() => {
      if (document.hidden || Date.now() < pausedUntil.current) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 4) return;
      const step = (el.firstElementChild as HTMLElement | null)?.clientWidth ?? el.clientWidth * 0.8;
      if (el.scrollLeft >= max - 4) el.scrollTo({ left: 0, behavior: 'smooth' });
      else el.scrollBy({ left: step + 12, behavior: 'smooth' });
    }, 4000);

    return () => {
      window.clearInterval(id);
      el.removeEventListener('pointerdown', onTouch);
      el.removeEventListener('touchstart', onTouch);
      el.removeEventListener('wheel', onTouch);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
      el.removeEventListener('focusin', onEnter);
      el.removeEventListener('focusout', onLeave);
    };
  }, [products.length]);

  const go = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    pausedUntil.current = Date.now() + 10000;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  const arrowBtn = (dir: 1 | -1, enabled: boolean, label: string) => (
    <button
      type="button"
      onClick={() => go(dir)}
      disabled={!enabled}
      aria-label={label}
      className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-full transition-all disabled:opacity-35 disabled:cursor-not-allowed hover:scale-105 active:scale-95 shadow-md"
      style={{ backgroundColor: 'var(--c-primary)', color: '#fff' }}
    >
      <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dir === -1 ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 18l6-6-6-6" />}
      </svg>
    </button>
  );

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      className="relative rounded-2xl p-4 sm:p-5 md:p-6 mb-6 md:mb-8 overflow-hidden"
      style={{
        background:
          'linear-gradient(135deg, var(--c-primary-soft) 0%, var(--c-primary-soft) 55%, color-mix(in srgb, var(--c-primary) 22%, white) 100%)',
        boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--c-primary) 18%, transparent)',
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-4 md:mb-5">
        <h2 className="flex items-center gap-2 text-xl md:text-2xl min-w-0" style={{ color: 'var(--c-primary)' }}>
          <svg viewBox="0 0 24 24" width={22} height={22} fill="currentColor" aria-hidden="true" className="shrink-0">
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
          <span className="truncate">{title}</span>
        </h2>
        <div className="flex items-center gap-2 shrink-0">
          {arrowBtn(-1, ui.prev, prevLabel)}
          {arrowBtn(1, ui.next, nextLabel)}
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-3 md:gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 sm:-mx-5 sm:px-5 md:-mx-6 md:px-6 [&::-webkit-scrollbar]:hidden"
        style={{
          scrollbarWidth: 'none',
          WebkitOverflowScrolling: 'touch',
          overscrollBehaviorX: 'contain',
          scrollPaddingInline: '1rem',
        }}
      >
        {products.map((p, i) => (
          <div
            key={p.id}
            className={`relative snap-start shrink-0 w-[46%] min-[480px]:w-[38%] md:w-[31%] xl:w-[23.5%] ${CARD_CLAMP}`}
          >
            {i < 3 && (
              <span
                className="absolute z-10 top-2 left-2 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none shadow pointer-events-none"
                style={{ backgroundColor: 'var(--c-primary)', color: '#fff' }}
              >
                {badge}
              </span>
            )}
            <ProductCard product={p} hideBadge  />
          </div>
        ))}
      </div>

      {ui.scrollable && (
        <div
          className="relative h-1 rounded-full mt-1 md:mt-2 overflow-hidden"
          style={{ backgroundColor: 'rgba(0,0,0,0.1)' }}
          aria-hidden="true"
        >
          <div
            className="absolute top-0 h-full rounded-full transition-[left] duration-150"
            style={{ width: `${ui.thumbW}%`, left: `${ui.thumbLeft}%`, backgroundColor: 'var(--c-primary)' }}
          />
        </div>
      )}
    </section>
  );
}

/* ---------- Переключатель 1 / 2 карточки (только телефон) ---------- */

function ColsToggle({ cols, onChange, labelOne, labelTwo }: {
  cols: Cols;
  onChange: (c: Cols) => void;
  labelOne: string;
  labelTwo: string;
}) {
  const btn = (value: Cols, label: string, icon: React.ReactNode) => {
    const active = cols === value;
    return (
      <button
        type="button"
        onClick={() => onChange(value)}
        aria-label={label}
        aria-pressed={active}
        className="w-10 h-10 inline-flex items-center justify-center transition-colors"
        style={{
          backgroundColor: active ? 'var(--c-primary)' : '#fff',
          color: active ? '#fff' : 'var(--c-muted)',
        }}
      >
        {icon}
      </button>
    );
  };
  return (
    <div className="sm:hidden inline-flex overflow-hidden rounded-lg border border-black/10 shrink-0" role="group">
      {btn(1, labelOne,
        <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true">
          <rect x="4" y="5" width="16" height="6" rx="1.5" /><rect x="4" y="13" width="16" height="6" rx="1.5" />
        </svg>
      )}
      {btn(2, labelTwo,
        <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true">
          <rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" />
          <rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" />
        </svg>
      )}
    </div>
  );
}

/* ---------- Основной вид ---------- */

function CategoryListView({ category, allProducts, seo, activeSubSlug, titleOverride }: {
  category: Category;
  allProducts: Product[];
  seo: { title: string; paragraphs: string[] };
  activeSubSlug?: string;
  titleOverride?: string;
}) {
  const { lang, t } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  const [sort, setSort] = useState<SortKey>('recommended');
  const [cols, setCols] = useState<Cols>(2); // по умолчанию на телефоне — 2 в ряд
  const chipsRef = useRef<HTMLDivElement>(null);

  const L = lang === 'ru'
    ? { rec: 'Рекомендуем', badge: 'Хит', prev: 'Назад', next: 'Вперёд', count: 'Товаров', one: 'Одна карточка в ряд', two: 'Две карточки в ряд' }
    : { rec: 'Рекомендуємо', badge: 'Хіт', prev: 'Назад', next: 'Вперед', count: 'Товарів', one: 'Одна картка в ряд', two: 'Дві картки в ряд' };

  // запоминаем выбор пользователя
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(COLS_KEY);
      if (v === '1') setCols(1);
    } catch { /* ignore */ }
  }, []);
  const changeCols = (c: Cols) => {
    setCols(c);
    try { window.localStorage.setItem(COLS_KEY, String(c)); } catch { /* ignore */ }
  };

  const activeSub = activeSubSlug ? category.subcategories.find((s) => s.slug === activeSubSlug) : undefined;

  usePageMeta({
    title: activeSub?.metaTitle ?? category.metaTitle,
    description: activeSub?.metaDescription ?? category.metaDescription,
    canonicalPath: activeSubSlug ? lp(`/cat/${category.slug}/${activeSubSlug}/`) : lp(`/cat/${category.slug}/`),
  });

  const products = useMemo(() => {
    const list = [...allProducts];
    switch (sort) {
      case 'price-asc': return list.sort((a, b) => a.price - b.price);
      case 'price-desc': return list.sort((a, b) => b.price - a.price);
      case 'name': return list.sort((a, b) => a.title.localeCompare(b.title, lang === 'ru' ? 'ru' : 'uk'));
      default: return list.sort((a, b) => (a.recommended ?? 999) - (b.recommended ?? 999));
    }
  }, [allProducts, sort, lang]);

  // рекомендованные — для свайпера сверху
  const recommended = useMemo(
    () => allProducts
      .filter((p) => p.recommended != null)
      .sort((a, b) => (a.recommended ?? 999) - (b.recommended ?? 999))
      .slice(0, 12),
    [allProducts],
  );

  // активный чип подкатегории — в центр на мобильном
  useEffect(() => {
    const el = chipsRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    el?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [activeSubSlug]);

  const sortOptions: { key: SortKey; label: string }[] = [
    { key: 'recommended', label: t.sortRecommended },
    { key: 'price-asc', label: t.sortPriceAsc },
    { key: 'price-desc', label: t.sortPriceDesc },
    { key: 'name', label: t.sortName },
  ];

  const crumbs = [
    { label: t.home, to: lp('/') },
    { label: category.name, to: lp(`/cat/${category.slug}/`) },
    ...(activeSub ? [{ label: activeSub.name, to: lp(`/cat/${category.slug}/${activeSub.slug}/`) }] : []),
  ];

  const navItems = [
    { slug: undefined as string | undefined, name: t.allProducts, to: lp(`/cat/${category.slug}/`) },
    ...category.subcategories.map((s: Subcategory) => ({
      slug: s.slug as string | undefined,
      name: s.name,
      to: lp(`/cat/${category.slug}/${s.slug}/`),
    })),
  ];

  // десктоп: боковая панель
  const sidePanel = (
    <div className="card p-5 md:p-6">
      <h3 className="text-lg mb-4">{category.name}</h3>
      <ul className="space-y-1.5 text-[15px]">
        {navItems.map((item) => {
          const active = item.slug === activeSubSlug;
          return (
            <li key={item.slug ?? 'all'}>
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`block px-3 py-2 rounded-md transition-colors hover:opacity-80 ${active ? 'font-semibold' : ''}`}
                style={{
                  backgroundColor: active ? 'var(--c-primary-soft)' : undefined,
                  color: active ? 'var(--c-primary)' : undefined,
                }}
              >
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  // сетка: на телефоне 1 или 2 (выбор), дальше 2 → 3
  const gridCols = cols === 2 ? 'grid-cols-2' : 'grid-cols-1';

  return (
    // overflow-x-clip: страница больше не «уезжает» вбок на телефоне
    <div className="overflow-x-clip">
      <Section className="!pt-4 md:!pt-6">
        <div className="container-p">
          <Breadcrumbs items={crumbs} />

          <h1 className="text-2xl sm:text-3xl md:text-4xl mb-4 md:mb-6 break-words">
            {titleOverride || category.heroTitle || category.name}
          </h1>

          {/* мобильные/планшет: горизонтальные чипы подкатегорий */}
          {navItems.length > 1 && (
            <div
              ref={chipsRef}
              className="lg:hidden -mx-4 px-4 mb-5 flex gap-2 overflow-x-auto pb-1 snap-x [&::-webkit-scrollbar]:hidden"
              style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}
            >
              {navItems.map((item) => {
                const active = item.slug === activeSubSlug;
                return (
                  <Link
                    key={item.slug ?? 'all'}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`snap-start shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm border transition-colors ${active ? 'font-semibold' : 'border-black/10'}`}
                    style={{
                      backgroundColor: active ? 'var(--c-primary)' : 'transparent',
                      color: active ? '#fff' : undefined,
                      borderColor: active ? 'var(--c-primary)' : undefined,
                    }}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>
          )}

          {recommended.length > 1 && (
            <RecommendedSlider
              products={recommended}
              title={L.rec}
              badge={L.badge}
              prevLabel={L.prev}
              nextLabel={L.next}
            />
          )}

          <div className="grid gap-6 grid-cols-[minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)] items-start">
            <aside className="hidden lg:block lg:sticky lg:top-24">{sidePanel}</aside>

            <div className="min-w-0">
              {/* панель: количество · сортировка · вид (1/2) */}
              <div className="flex items-center gap-2 sm:gap-4 mb-4 md:mb-6">
                <p className="text-[14px] sm:text-[15px] shrink-0" style={{ color: 'var(--c-muted)' }}>
                  {L.count}: <span className="font-semibold">{products.length}</span>
                </p>
                <label className="flex items-center gap-2 text-sm min-w-0 flex-1 sm:flex-none sm:ml-auto">
                  <span className="sr-only sm:not-sr-only shrink-0" style={{ color: 'var(--c-muted)' }}>{t.sort}:</span>
                  <select
                    aria-label={t.sort}
                    className="input !py-2 !px-3 text-sm min-w-0 w-full sm:w-auto h-10"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortKey)}
                  >
                    {sortOptions.map((o) => (
                      <option key={o.key} value={o.key}>{o.label}</option>
                    ))}
                  </select>
                </label>
                <ColsToggle cols={cols} onChange={changeCols} labelOne={L.one} labelTwo={L.two} />
              </div>

              {products.length === 0 ? (
                <div className="card p-8 text-center" style={{ color: 'var(--c-muted)' }}>
                  {t.notFoundProduct}
                </div>
              ) : (
                <div className={`grid gap-2.5 sm:gap-4 md:gap-5 ${gridCols} sm:grid-cols-2 xl:grid-cols-3`}>
                  {products.map((p) => (
                    <div key={p.id} className={`min-w-0 ${CARD_CLAMP}`}>
                      <ProductCard product={p} hideBadge  />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Section>

      <Section className="!pt-0">
        <div className="container-p">
          <div className="card p-5 sm:p-6 md:p-10 prose-seo">
            <h2 className="text-xl sm:text-2xl md:text-3xl mb-5">{seo.title}</h2>
            {seo.paragraphs.map((p, i) => (
              <p key={i} className="mb-4">{p}</p>
            ))}
          </div>
        </div>
      </Section>

      <BreadcrumbJsonLd items={crumbs} />
    </div>
  );
}

function NotFoundInline() {
  const { t, lang } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  usePageMeta({
    title: `${t.notFound} — 404 — BORO`,
    description: t.notFoundDesc,
    canonicalPath: lp('/404'),
  });
  return (
    <Section className="!pt-16 text-center">
      <div className="container-p">
        <h1 className="text-4xl mb-3">404</h1>
        <p className="text-lg mb-6" style={{ color: 'var(--c-muted)' }}>{t.notFoundCategory}</p>
        <Link to={lp('/')} className="btn-primary">{t.home}</Link>
      </div>
    </Section>
  );
}