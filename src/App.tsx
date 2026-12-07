import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { CartProvider } from '@/cart';
import { CartToast } from '@/components/Seo';
import { I18nProvider } from '@/i18n-context';
import type { Lang } from '@/data/i18n';
import { HomePage } from '@/pages/Home';
import { CatalogPage, NotFoundPage, InfoPage, ContactsPage, ReviewsInvitePage } from '@/pages/Info';
import { CategoryPage, SubcategoryPage } from '@/pages/Catalog';
import { ProductPage } from '@/pages/Product';
import { CartPage } from '@/pages/Cart';

function detectLang(pathname: string): Lang {
  return pathname === '/ru' || pathname.startsWith('/ru/') ? 'ru' : 'uk';
}

export default function App() {
  const location = useLocation();
  const lang = detectLang(location.pathname);
  const routePath = location.pathname.replace(/^\/(uk|ru)(?=\/|$)/, '') || '/';
  const routeLocation = { ...location, pathname: routePath };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <I18nProvider lang={lang}>
      <CartProvider>
        <Layout>
          <Routes location={routeLocation}>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/cat/:categorySlug" element={<CategoryPage />} />
            <Route path="/cat/:categorySlug/:subSlug" element={<SubcategoryPage />} />
            <Route path="/product/:slug" element={<ProductPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/dostavka-ta-oplata" element={<InfoPage pageKey="delivery" />} />
            <Route path="/obmin-i-povernennya" element={<InfoPage pageKey="returns" />} />
            <Route path="/kontakty" element={<ContactsPage />} />
            <Route path="/vidguky" element={<ReviewsInvitePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
        <CartToast />
      </CartProvider>
    </I18nProvider>
  );
}
