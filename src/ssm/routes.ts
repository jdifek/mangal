import {
  categoriesFor,
  productsFor,
  settingsFor,
} from '../data/content';

export const SITE_URL = 'https://mangal-burzhuyka.com.ua';

export type SiteRoute = {
  path: string;
  title: string;
  description: string;
  image?: string;
  jsonLd: unknown[];
};

function localizedPath(lang: 'uk' | 'ru', path: string): string {
  const clean = path.replace(/^\/(uk|ru)(?=\/|$)/, '') || '/';
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;

  return `/${lang}${normalized === '/' ? '/' : normalized}`;
}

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
  const routes: SiteRoute[] = [];

  for (const lang of ['uk', 'ru'] as const) {
    const isUk = lang === 'uk';

    const categories = categoriesFor(lang);
    const products = productsFor(lang);
    const settings = settingsFor(lang);

    const homePath = localizedPath(lang, '/');
    const catalogPath = localizedPath(lang, '/catalog/');

    const homeLabel = isUk ? 'Головна' : 'Главная';

    // Home
    routes.push({
      path: homePath,
      title: settings.home.metaTitle,
      description: settings.home.metaDescription,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Mangal BORO',
          url: SITE_URL + homePath,
        },
        crumbsLd([
          { label: homeLabel, to: homePath },
        ]),
      ],
    });

    // Catalog
    routes.push({
      path: catalogPath,
      title: isUk
        ? 'Каталог мангалів та буржуєк — BORO'
        : 'Каталог мангалов и буржуек — BORO',
      description: isUk
        ? 'Повний каталог: мангали розбірні та стаціонарні, буржуйки, аксесуари. Виробництво BORO, доставка по Україні, гарантія до 2 років.'
        : 'Полный каталог: разборные и стационарные мангалы, буржуйки и аксессуары. Производство BORO, доставка по Украине, гарантия до 2 лет.',
      jsonLd: [
        crumbsLd([
          { label: homeLabel, to: homePath },
          { label: isUk ? 'Каталог' : 'Каталог', to: catalogPath },
        ]),
      ],
    });

    // Categories and subcategories
    for (const cat of categories) {
      const catPath = localizedPath(lang, `/cat/${cat.slug}/`);

      routes.push({
        path: catPath,
        title: cat.metaTitle,
        description: cat.metaDescription,
        image: cat.image,
        jsonLd: [
          crumbsLd([
            { label: homeLabel, to: homePath },
            { label: cat.name, to: catPath },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: cat.name,
            description: cat.metaDescription,
            url: SITE_URL + catPath,
          },
        ],
      });

      for (const sub of cat.subcategories) {
        const subPath = localizedPath(
          lang,
          `/cat/${cat.slug}/${sub.slug}/`,
        );

        routes.push({
          path: subPath,
          title: sub.metaTitle,
          description: sub.metaDescription,
          image: sub.image,
          jsonLd: [
            crumbsLd([
              { label: homeLabel, to: homePath },
              { label: cat.name, to: catPath },
              { label: sub.name, to: subPath },
            ]),
          ],
        });
      }
    }

    // Products
    for (const p of products) {
      const cat = categories.find((c) => c.slug === p.category);
      const productPath = localizedPath(lang, `/product/${p.slug}/`);

      const crumbs = [
        { label: homeLabel, to: homePath },
        ...(cat
          ? [{
              label: cat.name,
              to: localizedPath(lang, `/cat/${cat.slug}/`),
            }]
          : []),
        { label: p.title, to: productPath },
      ];

      routes.push({
        path: productPath,
        title: isUk
          ? `${p.title} — купити за ${p.price} грн — BORO`
          : `${p.title} — купить за ${p.price} грн — BORO`,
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
            brand: {
              '@type': 'Brand',
              name: 'BORO',
            },
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: p.reviewsMeta.rating,
              reviewCount: p.reviewsMeta.count,
            },
            offers: {
              '@type': 'Offer',
              url: SITE_URL + productPath,
              priceCurrency: 'UAH',
              price: p.price,
              availability: 'https://schema.org/InStock',
            },
          },
        ],
      });
    }

    // Cart
    const cartPath = localizedPath(lang, '/cart/');

    routes.push({
      path: cartPath,
      title: isUk
        ? 'Кошик та оформлення замовлення — BORO'
        : 'Корзина и оформление заказа — BORO',
      description: isUk
        ? 'Оформлення замовлення: накладений платіж, доставка Новою Поштою по всій Україні.'
        : 'Оформление заказа: оплата при получении, доставка Новой Почтой по всей Украине.',
      jsonLd: [
        crumbsLd([
          { label: homeLabel, to: homePath },
          { label: isUk ? 'Кошик' : 'Корзина', to: cartPath },
        ]),
      ],
    });

    // Information pages
    const infoPages = [
      {
        key: 'delivery',
        route: '/dostavka-ta-oplata/',
        page: settings.infoPages.delivery,
        label: settings.infoLinks.delivery.label,
      },
      {
        key: 'returns',
        route: '/obmin-i-povernennya/',
        page: settings.infoPages.returns,
        label: settings.infoLinks.returns.label,
      },
      {
        key: 'contacts',
        route: '/kontakty/',
        page: settings.infoPages.contacts,
        label: settings.infoLinks.contacts.label,
      },
    ];

    for (const info of infoPages) {
      const path = localizedPath(lang, info.route);

      routes.push({
        path,
        title: info.page.metaTitle,
        description: info.page.metaDescription,
        jsonLd: [
          crumbsLd([
            { label: homeLabel, to: homePath },
            { label: info.label, to: path },
          ]),
        ],
      });
    }
  }

  return routes;
}
