export type Subcategory = {
  slug: string;
  name: string;
  metaTitle: string;
  metaDescription: string;
  heroTitle?: string;
  image: string;
  seo: { title: string; paragraphs: string[] };
};

export type Category = {
  slug: string;
  name: string;
  metaTitle: string;
  metaDescription: string;
  heroTitle?: string;
  image: string;
  seo: { title: string; paragraphs: string[] };
  subcategories: Subcategory[];
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  category: string;
  subcategory: string | null;
  price: number;
  oldPrice: number | null;
  recommended: number | null;
  featured: boolean;
  model: string;
  short: string;
  images: string[];
  description: string;
  specs: { name: string; value: string }[];
  reviewsMeta: { rating: number; count: number };
};

export type Settings = {
  site: {
    name: string;
    domain: string;
    logoText: string;
    phone: string;
    phoneRaw: string;
    email: string;
    telegram: string;
    instagram: string;
    schedule: string;
  };
  home: {
    metaTitle: string;
    metaDescription: string;
    heroTitle: string;
    heroSubtitle: string;
    seoBlock: { title: string; paragraphs: string[] };
  };
  catalogSeo: {
    metaTitle: string;
    metaDescription: string;
    title: string;
    paragraphs: string[];
  };
  usp: { icon: string; title: string; text: string }[];
  footer: { about: string; categoriesTitle: string; infoTitle: string; contactsTitle: string };
  infoLinks: Record<'delivery' | 'returns' | 'contacts', { label: string; path: string }>;
  infoPages: Record<'delivery' | 'returns' | 'contacts', InfoPageData>;
  reviewInvite: { metaTitle: string; metaDescription: string; title: string; text: string };
};

export type InfoPageData = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  text?: string;
  sections?: { h: string; p: string }[];
};
