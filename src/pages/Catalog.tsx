import { Link, useParams } from 'react-router-dom';
import { getCategory, getProductsByCategory, getSubcategory } from '@/data/content';
import { useI18n, langPath } from '@/i18n-context';
import { usePageMeta, BreadcrumbJsonLd } from '@/components/Seo';
import { Section } from '@/components/ui';
import { ProductCard } from '@/components/common';
import type { Category, Subcategory, Product } from '@/data/types';
import { useMemo, useState } from 'react';

type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'name';

export function CategoryPage() {
  const { categorySlug } = useParams<{ categorySlug: string }>();
  const { lang, t } = useI18n();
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
  const [filtersOpen, setFiltersOpen] = useState(false);

  usePageMeta({
    title: activeSubSlug
      ? category.subcategories.find((s) => s.slug === activeSubSlug)?.metaTitle ?? category.metaTitle
      : category.metaTitle,
    description: activeSubSlug
      ? category.subcategories.find((s) => s.slug === activeSubSlug)?.metaDescription ?? category.metaDescription
      : category.metaDescription,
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

  const sortOptions: { key: SortKey; label: string }[] = [
    { key: 'recommended', label: t.sortRecommended },
    { key: 'price-asc', label: t.sortPriceAsc },
    { key: 'price-desc', label: t.sortPriceDesc },
    { key: 'name', label: t.sortName },
  ];

  const crumbs = [
    { label: t.home, to: lp('/') },
    { label: category.name, to: lp(`/cat/${category.slug}/`) },
    ...(activeSubSlug
      ? [{ label: category.subcategories.find((s) => s.slug === activeSubSlug)?.name ?? '', to: lp(`/cat/${category.slug}/${activeSubSlug}/`) }]
      : []),
  ];

  const filterPanel = (
    <div className="card p-5 md:p-6">
      <h3 className="text-lg mb-4">{category.name}</h3>
      <ul className="space-y-1.5 text-[15px]">
        <li>
          <Link
            to={lp(`/cat/${category.slug}/`)}
            className={`block px-3 py-2 rounded-md transition-colors ${!activeSubSlug ? 'font-semibold' : ''}`}
            style={{
              backgroundColor: !activeSubSlug ? 'var(--c-primary-soft)' : undefined,
              color: !activeSubSlug ? 'var(--c-primary)' : undefined,
            }}
          >
            {t.allProducts}
          </Link>
        </li>
        {category.subcategories.map((sub: Subcategory) => {
          const active = activeSubSlug === sub.slug;
          return (
            <li key={sub.slug}>
              <Link
                to={lp(`/cat/${category.slug}/${sub.slug}/`)}
                className={`block px-3 py-2 rounded-md transition-colors ${active ? 'font-semibold' : ''}`}
                style={{
                  backgroundColor: active ? 'var(--c-primary-soft)' : undefined,
                  color: active ? 'var(--c-primary)' : undefined,
                }}
              >
                {sub.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <>
      <Section className="!pt-6">
        <div className="container-p">
          <div className="lg:hidden mb-4">
            <button type="button" className="btn-secondary w-full" onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen}>
              <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M4 6h16M7 12h10m-7 6h4" /></svg>
              {filtersOpen ? t.collapseFilter : t.filterAndSubs}
            </button>
            {filtersOpen && <div className="mt-3">{filterPanel}</div>}
          </div>

          <div className="grid gap-6 lg:grid-cols-[260px_1fr] items-start">
            <aside className="hidden lg:block lg:sticky lg:top-24">{filterPanel}</aside>

            <div>
              <h1 className="text-3xl md:text-4xl mb-6">
                {titleOverride || category.heroTitle || category.name}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <p className="text-[15px]" style={{ color: 'var(--c-muted)' }}>{products.length}</p>
                <label className="flex items-center gap-2 text-sm">
                  <span style={{ color: 'var(--c-muted)' }}>{t.sort}:</span>
                  <select className="input !py-2 !px-3 !w-auto text-sm" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                    {sortOptions.map((o) => (
                      <option key={o.key} value={o.key}>{o.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              {products.length === 0 ? (
                <p style={{ color: 'var(--c-muted)' }}>{t.notFoundProduct}</p>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Section>

      <Section className="!pt-0">
        <div className="container-p">
          <div className="card p-6 md:p-10 prose-seo">
            <h2 className="text-2xl md:text-3xl mb-5">{seo.title}</h2>
            {seo.paragraphs.map((p, i) => (
              <p key={i} className="mb-4">{p}</p>
            ))}
          </div>
        </div>
      </Section>

      <BreadcrumbJsonLd items={crumbs} />
    </>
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
