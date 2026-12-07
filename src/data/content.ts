import { getData } from './i18n';
import type { Lang } from './i18n';
import type { Category, Product, Settings } from './types';

export type { Lang };

export function useLangData(lang: Lang) {
  const { categories, products, settings } = getData(lang);
  return { categories, products, settings } as {
    categories: Category[];
    products: Product[];
    settings: Settings;
  };
}

export function categoriesFor(lang: Lang): Category[] {
  return getData(lang).categories;
}

export function productsFor(lang: Lang): Product[] {
  return getData(lang).products;
}

export function settingsFor(lang: Lang): Settings {
  return getData(lang).settings;
}

export function getCategory(lang: Lang, slug: string): Category | undefined {
  return categoriesFor(lang).find((c) => c.slug === slug);
}

export function getSubcategory(lang: Lang, categorySlug: string, subSlug: string) {
  const category = getCategory(lang, categorySlug);
  if (!category) return undefined;
  const sub = category.subcategories.find((s) => s.slug === subSlug);
  return sub ? { category, sub } : undefined;
}

export function getProductsByCategory(lang: Lang, categorySlug: string, subSlug?: string): Product[] {
  return productsFor(lang)
    .filter((p) => p.category === categorySlug && (subSlug ? p.subcategory === subSlug : true))
    .sort((a, b) => (a.recommended ?? 999) - (b.recommended ?? 999));
}

export function getProduct(lang: Lang, slug: string): Product | undefined {
  return productsFor(lang).find((p) => p.slug === slug);
}

export function getRecommended(lang: Lang): Product[] {
  return productsFor(lang)
    .filter((p) => p.recommended != null)
    .sort((a, b) => (a.recommended ?? 999) - (b.recommended ?? 999));
}

export function getFeatured(lang: Lang): Product[] {
  return productsFor(lang).filter((p) => p.featured);
}

export function formatPrice(n: number, lang: Lang): string {
  const locale = lang === 'ru' ? 'ru-UA' : 'uk-UA';
  return `${n.toLocaleString(locale)} грн.`;
}
