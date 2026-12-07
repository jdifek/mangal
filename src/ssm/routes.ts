import { categoriesFor, productsFor } from '../data/content';

export const SITE_URL = 'https://mangal-burzhuyka.com.ua';

export type SiteRoute = {
  path: string; // without domain, with trailing slash
  title: string;
  description: string;
  image?: string;
  jsonLd: unknown[];
};

function crumbsLd(crumbs: { label: string; to?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      ...(c.to ? { item: SITE_URL + c.to } : {}),
    })),
  };
}

export function buildRoutes(): SiteRoute[] {
  const categories = categoriesFor('uk');
  const products = productsFor('uk');
  const routes: SiteRoute[] = [];

  // Home
  routes.push({
    path: '/',
    title: 'Мангали та буржуйки від виробника — BORO',
    description:
      'Мангали розбірні та стаціонарні, буржуйки на дровах. Власне виробництво, товста сталь 3–5 мм, доставка Новою Поштою по всій Україні, гарантія до 2 років.',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Mangal BORO',
        url: SITE_URL,
      },
      crumbsLd([{ label: 'Головна', to: '/' }]),
    ],
  });

  // Catalog
  routes.push({
    path: '/catalog/',
    title: 'Каталог мангалів та буржуєк — BORO',
    description:
      'Повний каталог: мангали розбірні та стаціонарні, буржуйки, аксесуари. Виробництво BORO, доставка по Україні, гарантія до 2 років.',
    jsonLd: [crumbsLd([{ label: 'Головна', to: '/' }, { label: 'Каталог', to: '/catalog/' }])],
  });

  // Categories & subcategories
  for (const cat of categories) {
    routes.push({
      path: `/cat/${cat.slug}/`,
      title: cat.metaTitle,
      description: cat.metaDescription,
      image: cat.image,
      jsonLd: [
        crumbsLd([{ label: 'Головна', to: '/' }, { label: cat.name, to: `/cat/${cat.slug}/` }]),
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: cat.name,
          description: cat.metaDescription,
          url: `${SITE_URL}/cat/${cat.slug}/`,
        },
      ],
    });
    for (const sub of cat.subcategories) {
      routes.push({
        path: `/cat/${cat.slug}/${sub.slug}/`,
        title: sub.metaTitle,
        description: sub.metaDescription,
        image: sub.image,
        jsonLd: [
          crumbsLd([
            { label: 'Головна', to: '/' },
            { label: cat.name, to: `/cat/${cat.slug}/` },
            { label: sub.name, to: `/cat/${cat.slug}/${sub.slug}/` },
          ]),
        ],
      });
    }
  }

  // Products
  for (const p of products) {
    const cat = categories.find((c) => c.slug === p.category);
    const crumbs = [
      { label: 'Головна', to: '/' },
      ...(cat ? [{ label: cat.name, to: `/cat/${cat.slug}/` }] : []),
      { label: p.title, to: `/product/${p.slug}/` },
    ];
    routes.push({
      path: `/product/${p.slug}/`,
      title: `${p.title} — купити за ${p.price} грн — BORO`,
      description: p.short,
      image: p.images[0],
      jsonLd: [
        crumbsLd(crumbs),
        {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: p.title,
          image: p.images,
          description: p.description,
          sku: p.model,
          brand: { '@type': 'Brand', name: 'BORO' },
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: p.reviewsMeta.rating,
            reviewCount: p.reviewsMeta.count,
          },
          offers: {
            '@type': 'Offer',
            url: `${SITE_URL}/product/${p.slug}/`,
            priceCurrency: 'UAH',
            price: p.price,
            availability: 'https://schema.org/InStock',
          },
        },
      ],
    });
  }

  // Cart, info pages
  routes.push(
    {
      path: '/cart/',
      title: 'Кошик та оформлення замовлення — BORO',
      description:
        'Оформлення замовлення: накладений платіж (оплата при отриманні), доставка Новою Поштою по всій Україні.',
      jsonLd: [crumbsLd([{ label: 'Головна', to: '/' }, { label: 'Кошик', to: '/cart/' }])],
    },
    {
      path: '/dostavka-ta-oplata/',
      title: 'Доставка та оплата — Нова Пошта, накладений платіж — BORO',
      description:
        'Доставка мангалів і буржуєк Новою Поштою по всій Україні. Оплата при отриманні (накладений платіж). Відправка 1–2 дні.',
      jsonLd: [crumbsLd([{ label: 'Головна', to: '/' }, { label: 'Доставка та оплата', to: '/dostavka-ta-oplata/' }])],
    },
    {
      path: '/obmin-i-povernennya/',
      title: 'Обмін і повернення — BORO',
      description: 'Умови обміну та повернення мангалів і буржуєк BORO: строки, порядок дій, гарантія до 2 років.',
      jsonLd: [crumbsLd([{ label: 'Головна', to: '/' }, { label: 'Обмін і повернення', to: '/obmin-i-povernennya/' }])],
    },
    {
      path: '/kontakty/',
      title: 'Контакти — телефони, email, месенджери — BORO',
      description: 'Звʼяжться з нами: телефон, email, Telegram, Instagram. Консультація щодо вибору мангала чи буржуйки — безкоштовно.',
      jsonLd: [crumbsLd([{ label: 'Головна', to: '/' }, { label: 'Контакти', to: '/kontakty/' }])],
    },
  );

  return routes;
}
