import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { settingsFor, categoriesFor, productsFor, getRecommended } from '@/data/content';
import { useI18n, langPath } from '@/i18n-context';
import { usePageMeta, setJsonLd, BreadcrumbJsonLd } from '@/components/Seo';
import { Section, UspIcon } from '@/components/ui';
import { SectionTitle, CategoryCard, ProductGrid } from '@/components/common';
import { SITE_URL } from '@/ssm/routes';

export function HomePage() {
  const { lang, t } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  const settings = settingsFor(lang);
  const categories = categoriesFor(lang);
  const products = productsFor(lang);
  const [visible, setVisible] = useState(6);

  usePageMeta({
    title: settings.home.metaTitle,
    description: settings.home.metaDescription,
    canonicalPath: lp('/'),
  });

  useEffect(() => {
    setJsonLd({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: settings.site.name,
      url: settings.site.domain,
    }, 'ld-website');
  }, [settings]);

  const recommended = getRecommended(lang);
  const all = [...products].sort((a, b) => (a.recommended ?? 999) - (b.recommended ?? 999));

  return (
    <>
      <Section className="!pt-8 md:!pt-12">
        <div className="container-p">
          <div className="card overflow-hidden">
            <div className="grid md:grid-cols-2">
              <div className="p-8 md:p-12 flex flex-col justify-center gap-5">
                <h1 className="text-3xl md:text-4xl">{settings.home.heroTitle}</h1>
                <p className="text-lg" style={{ color: 'var(--c-muted)' }}>{settings.home.heroSubtitle}</p>
                <div className="flex flex-wrap gap-3 mt-2">
                  {categories.map((cat) => (
                    <Link key={cat.slug} to={lp(`/cat/${cat.slug}/`)} className="btn-primary">
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="hidden md:block min-h-[320px]" style={{ backgroundColor: '#efe9df' }}>
                <img
                  src={categories[0]?.image}
                  alt={settings.home.heroTitle}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </Section>

      <Section className="!py-6">
        <div className="container-p">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {settings.usp.map((u, i) => (
              <div key={i} className="card p-4 flex items-center gap-3">
                <span className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--c-primary-soft)', color: 'var(--c-primary)' }}>
                  <UspIcon name={u.icon} />
                </span>
                <div>
                  <div className="text-[15px] font-medium leading-tight">{u.title}</div>
                  <div className="text-sm" style={{ color: 'var(--c-muted)' }}>{u.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section>
        <div className="container-p">
          <SectionTitle>{t.categories}</SectionTitle>
          <div className="grid gap-5 sm:grid-cols-2">
            {categories.map((cat) => (
              <CategoryCard
                key={cat.slug}
                href={lp(`/cat/${cat.slug}/`)}
                title={cat.name}
                image={cat.image}
                description={cat.subcategories.map((s) => s.name).join(' · ')}
              />
            ))}
          </div>
        </div>
      </Section>

      {recommended.length > 0 && (
        <Section>
          <div className="container-p">
            <SectionTitle>{t.recommended}</SectionTitle>
            <ProductGrid products={recommended} />
          </div>
        </Section>
      )}

      <Section>
        <div className="container-p">
          <SectionTitle
            extra={
              all.length > visible ? (
                <button type="button" className="btn-secondary !py-2 !px-4 text-sm" onClick={() => setVisible((v) => v + 6)}>
                  {t.showMore}
                </button>
              ) : undefined
            }
          >
            {t.allProducts}
          </SectionTitle>
          <ProductGrid products={all.slice(0, visible)} />
        </div>
      </Section>

      <Section>
        <div className="container-p">
          <div className="card p-6 md:p-10 prose-seo">
            <h2 className="text-2xl md:text-3xl mb-5">{settings.home.seoBlock.title}</h2>
            {settings.home.seoBlock.paragraphs.map((p, i) => (
              <p key={i} className="mb-4">{p}</p>
            ))}
          </div>
        </div>
      </Section>

      <BreadcrumbJsonLd items={[{ label: t.home, to: lp('/') }]} />
      <HrefLangLinks />
    </>
  );
}

export function HrefLangLinks() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `document.head.insertAdjacentHTML('beforeend','<link rel="alternate" hreflang="uk" href="${SITE_URL}/" /><link rel="alternate" hreflang="ru" href="${SITE_URL}/ru/" /><link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />')`,
        }}
      />
    </>
  );
}
