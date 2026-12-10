import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProduct, getCategory, getRecommended, formatPrice } from '@/data/content';
import { useI18n, langPath } from '@/i18n-context';
import { usePageMeta, setJsonLd, BreadcrumbJsonLd } from '@/components/Seo';
import { Section } from '@/components/ui';
import { ProductGrid, QtyStepper } from '@/components/common';
import { ProductReviews } from '@/components/ProductReviews';
import { BuyOneClick } from '@/components/BuyOneClick';
import { useCart } from '@/cart';

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useI18n();
  const product = slug ? getProduct(lang, slug) : undefined;
  if (!product) return <NotFoundInline />;
  return <ProductView slug={product.slug} />;
}

function ProductView({ slug }: { slug: string }) {
  const { lang, t } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  const product = getProduct(lang, slug)!;
  const category = getCategory(lang, product.category);
  const { add } = useCart();
  const [imgIdx, setImgIdx] = useState(0);
  const [qty, setQty] = useState(1);

  const rating = product.reviewsMeta?.rating ?? 0;
  const reviewsCount = product.reviewsMeta?.count ?? 0;
  const images: string[] = product.images?.length ? product.images : ['/placeholder.svg'];
  const specs = product.specs ?? [];

  usePageMeta({
    title: `${product.title} — ${formatPrice(product.price, lang)} — BORO`,
    description: product.short,
    canonicalPath: lp(`/product/${product.slug}/`),
    ogImage: images[0],
  });

  useEffect(() => {
    setJsonLd({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      image: images,
      description: product.description,
      sku: product.model,
      brand: { '@type': 'Brand', name: 'BORO' },
      ...(reviewsCount > 0 && {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: rating,
          reviewCount: reviewsCount,
        },
      }),
      offers: {
        '@type': 'Offer',
        url: `https://mangal-burzhuyka.com.ua${lp(`/product/${product.slug}/`)}`,
        priceCurrency: 'UAH',
        price: product.price,
        availability: 'https://schema.org/InStock',
      },
    }, 'ld-product');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, lang]);

  const crumbs = [
    { label: t.home, to: lp('/') },
    { label: category?.name ?? '', to: category ? lp(`/cat/${category.slug}/`) : undefined },
    { label: product.title, to: lp(`/product/${product.slug}/`) },
  ];

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const anchors = [
    { id: 'opys', label: t.description },
    ...(specs.length ? [{ id: 'kharakterystyky', label: t.specs }] : []),
    { id: 'vidguky', label: `${t.reviews} (${reviewsCount})` },
    { id: 'dostavka', label: t.deliveryPayment },
  ];

  const recommended = getRecommended(lang).filter((p) => p.id !== product.id).slice(0, 3);

  return (
    <>
      <Section className="!pt-6">
        <div className="container-p">
          <div className="card overflow-hidden">
            <div className="grid md:grid-cols-2">
              <div className="p-4 md:p-6">
                <div className="aspect-[4/3] overflow-hidden rounded-lg mb-3" style={{ backgroundColor: '#efe9df' }}>
                  <img src={images[imgIdx] ?? images[0]} alt={product.title} className="w-full h-full object-cover" />
                </div>
                {images.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {images.map((src, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setImgIdx(i)}
                        className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${i === imgIdx ? '' : 'opacity-60'}`}
                        style={{ borderColor: i === imgIdx ? 'var(--c-primary)' : 'transparent' }}
                        aria-label={`Фото ${i + 1}`}
                      >
                        <img src={src} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-6 md:p-8 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <h1 className="text-2xl md:text-3xl leading-tight">{product.title}</h1>
                  {product.recommended != null && (
                    <span className="badge-recommended shrink-0 text-xs font-semibold px-2.5 py-1.5 rounded-md">★</span>
                  )}
                </div>
                <p style={{ color: 'var(--c-muted)' }}>{t.model}: {product.model}</p>
                <div className="flex items-end gap-3">
                  {product.oldPrice && <span className="text-xl line-through" style={{ color: 'var(--c-muted)' }}>{formatPrice(product.oldPrice, lang)}</span>}
                  <span className="text-3xl font-semibold">{formatPrice(product.price, lang)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <QtyStepper qty={qty} onChange={(n) => setQty(Math.max(1, n))} />
                  <button
                    type="button"
                    className="btn-primary grow"
                    onClick={() =>
                      add(
                        {
                          productId: product.id,
                          slug: product.slug,
                          title: product.title,
                          price: product.price,
                          image: images[0],
                        },
                        qty,
                      )
                    }
                  >
                    {t.toCart}
                  </button>
                </div>
                <BuyOneClick product={product} qty={qty} />
                <ul className="mt-2 text-sm space-y-1" style={{ color: 'var(--c-muted)' }}>
                  <li>• {t.deliveryPayment}</li>
                  <li>• {t.codTitle}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Section>

      <Section className="!pt-0">
        <div className="container-p">
          <div className="flex flex-wrap gap-2 mb-8">
            {anchors.map((a) => (
              <button key={a.id} type="button" className="btn-secondary !py-2 !px-4 text-sm" onClick={() => scrollTo(a.id)}>
                {a.label}
              </button>
            ))}
          </div>

          <section id="opys" className="card p-6 md:p-8 mb-6 scroll-mt-24">
            <h2 className="text-2xl mb-4">{t.description}</h2>
            <div className="prose-seo"><p>{product.description}</p></div>
          </section>

          {specs.length > 0 && (
            <section id="kharakterystyky" className="card p-6 md:p-8 mb-6 scroll-mt-24">
              <h2 className="text-2xl mb-4">{t.specs}</h2>
              <table className="w-full max-w-xl">
                <tbody>
                  {specs.map((s, i) => (
                    <tr key={i} className="border-b last:border-b-0" style={{ borderColor: 'var(--c-border)' }}>
                      <td className="py-2 pr-4" style={{ color: 'var(--c-muted)' }}>{s.name}</td>
                      <td className="py-2 font-medium">{s.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section id="vidguky" className="card p-6 md:p-8 mb-6 scroll-mt-24">
            <h2 className="text-2xl mb-4">{t.reviews}</h2>
            <ProductReviews product={product} />
          </section>

          <section id="dostavka" className="card p-6 md:p-8 scroll-mt-24">
            <h2 className="text-2xl mb-4">{t.deliveryPayment}</h2>
            <div className="prose-seo space-y-4">
              <p>{t.codDesc}</p>
              <p>{t.weightNote}</p>
              <p>
                <Link to={lp('/dostavka-ta-oplata/')} className="text-[#c2410c] underline">{t.deliveryPayment}</Link>
              </p>
            </div>
          </section>
        </div>
      </Section>

      {recommended.length > 0 && (
        <Section className="!pt-0">
          <div className="container-p">
            <h2 className="text-2xl md:text-3xl mb-6">{t.recommended}</h2>
            <ProductGrid products={recommended} />
          </div>
        </Section>
      )}

      <BreadcrumbJsonLd items={crumbs} />
    </>
  );
}

function NotFoundInline() {
  const { t, lang } = useI18n();
  const lp = (p: string) => langPath(lang, p);
  usePageMeta({
    title: `${t.notFoundProduct} — BORO`,
    description: t.notFoundDesc,
    canonicalPath: lp('/404'),
  });
  return (
    <Section className="!pt-16 text-center">
      <div className="container-p">
        <h1 className="text-4xl mb-3">404</h1>
        <p className="text-lg mb-6" style={{ color: 'var(--c-muted)' }}>{t.notFoundProduct}</p>
        <Link to={lp('/')} className="btn-primary">{t.home}</Link>
      </div>
    </Section>
  );
}