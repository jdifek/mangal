import { Link } from 'react-router-dom';
import { settingsFor, categoriesFor } from '@/data/content';
import { useI18n, langPath } from '@/i18n-context';
import { usePageMeta, BreadcrumbJsonLd } from '@/components/Seo';
import { Section } from '@/components/ui';
import { CategoryCard } from '@/components/common';
import type { InfoPageData } from '@/data/types';

export function CatalogPage() {
  const { lang, t } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  const settings = settingsFor(lang);
  const categories = categoriesFor(lang);

  usePageMeta({
    title: settings.catalogSeo.metaTitle,
    description: settings.catalogSeo.metaDescription,
    canonicalPath: lp('/catalog/'),
  });

  return (
    <>
      <Section className="!pt-8">
        <div className="container-p">
          <h1 className="text-3xl md:text-4xl mb-8">{settings.catalogSeo.title}</h1>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <CategoryCard key={cat.slug} href={lp(`/cat/${cat.slug}/`)} title={cat.name} image={cat.image} />
            ))}
          </div>
        </div>
      </Section>
      <Section>
        <div className="container-p">
          <div className="card p-6 md:p-10 prose-seo">
            <h2 className="text-2xl mb-5">{settings.catalogSeo.title}</h2>
            {settings.catalogSeo.paragraphs.map((p, i) => (
              <p key={i} className="mb-4">{p}</p>
            ))}
          </div>
        </div>
      </Section>
      <BreadcrumbJsonLd items={[{ label: t.home, to: lp('/') }, { label: t.catalog, to: lp('/catalog/') }]} />
    </>
  );
}

export function NotFoundPage() {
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
        <p className="text-lg mb-6" style={{ color: 'var(--c-muted)' }}>{t.notFound}</p>
        <Link to={lp('/')} className="btn-primary">{t.home}</Link>
      </div>
    </Section>
  );
}

const pageKeyToPath: Record<string, string> = {
  delivery: '/dostavka-ta-oplata/',
  returns: '/obmin-i-povernennya/',
  contacts: '/kontakty/',
};

export function InfoPage({ pageKey }: { pageKey: 'delivery' | 'returns' | 'contacts' }) {
  const { lang } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  const page: InfoPageData = settingsFor(lang).infoPages[pageKey];
  const path = pageKeyToPath[pageKey];

  usePageMeta({
    title: page.metaTitle,
    description: page.metaDescription,
    canonicalPath: lp(path),
  });

  const crumbs = [
    { label: useI18n().t.home, to: lp('/') },
    { label: page.title, to: lp(path) },
  ];

  return (
    <>
      <Section className="!pt-8">
        <div className="container-p">
          <h1 className="text-3xl md:text-4xl mb-6">{page.title}</h1>
          {page.text && <p className="text-lg mb-6" style={{ color: 'var(--c-muted)' }}>{page.text}</p>}
          {page.sections && (
            <div className="space-y-6 prose-seo">
              {page.sections.map((s, i) => (
                <div key={i}>
                  <h2 className="text-xl mb-2">{s.h}</h2>
                  <p>{s.p}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Section>
      <BreadcrumbJsonLd items={crumbs} />
    </>
  );
}

export function ContactsPage() {
  const { lang, t } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  const settings = settingsFor(lang);
  const { site } = settings;
  usePageMeta({
    title: settings.infoPages.contacts.metaTitle,
    description: settings.infoPages.contacts.metaDescription,
    canonicalPath: lp('/kontakty/'),
  });
  return (
    <Section className="!pt-8">
      <div className="container-p">
        <h1 className="text-3xl md:text-4xl mb-4">{settings.infoPages.contacts.title}</h1>
        <p className="text-lg mb-8" style={{ color: 'var(--c-muted)' }}>{settings.infoPages.contacts.text}</p>
        <div className="card p-6 md:p-8 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-lg mb-2">{t.orderCall}</h2>
            <a href={`tel:${site.phoneRaw}`} className="text-xl font-semibold text-[#c2410c]">{site.phone}</a>
            <p className="text-sm mt-1" style={{ color: 'var(--c-muted)' }}>{site.schedule}</p>
          </div>
          <div>
            <h2 className="text-lg mb-2">Email</h2>
            <a href={`mailto:${site.email}`} className="text-xl font-semibold text-[#c2410c]">{site.email}</a>
          </div>
          <div>
            <h2 className="text-lg mb-2">{t.orderCall}</h2>
            <div className="flex gap-3">
              <a href={site.telegram} target="_blank" rel="noopener noreferrer" className="btn-secondary !py-2">Telegram</a>
              <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="btn-secondary !py-2">Instagram</a>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}

export function ReviewsInvitePage() {
  const { lang, t } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  const settings = settingsFor(lang);
  usePageMeta({
    title: settings.reviewInvite.metaTitle,
    description: settings.reviewInvite.metaDescription,
    canonicalPath: lp('/vidguky/'),
  });
  return (
    <Section className="!pt-8">
      <div className="container-p max-w-2xl">
        <h1 className="text-3xl md:text-4xl mb-4">{settings.reviewInvite.title}</h1>
        <p className="text-lg mb-8" style={{ color: 'var(--c-muted)' }}>{settings.reviewInvite.text}</p>
        <div className="card p-6">
          <p style={{ color: 'var(--c-muted)' }}>{t.reviewsPageText}</p>
        </div>
      </div>
    </Section>
  );
}
