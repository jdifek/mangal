import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { Lang } from '@/data/i18n';
import { uiStrings } from '@/data/i18n';
import type { UiStrings } from '@/data/i18n';

type I18nValue = { lang: Lang; t: UiStrings };

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value: I18nValue = { lang, t: uiStrings[lang] };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

/** Builds an href with the language prefix: uk → /uk/path, ru → /ru/path */
export function langPath(lang: Lang, path: string): string {
  const cleanPath = path.replace(/^\/(uk|ru)(?=\/|$)/, '') || '/';
  const normalizedPath = cleanPath.startsWith('/')
    ? cleanPath
    : `/${cleanPath}`;

  return `/${lang}${normalizedPath === '/' ? '/' : normalizedPath}`;
}
