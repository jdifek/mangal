import { useEffect } from 'react';
import { useCart } from '@/cart';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(path: string) {
  const base = 'https://mangal-burzhuyka.com.ua';
  const href = base + path;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function setJsonLd(data: unknown, id: string) {
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function applyPageMeta({ title, description, canonicalPath, ogImage }: {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
}) {
  document.title = title;
  setMeta('name', 'description', description);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', 'https://mangal-burzhuyka.com.ua' + canonicalPath);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:site_name', 'Mangal BORO');
  if (ogImage) setMeta('property', 'og:image', ogImage);
  setCanonical(canonicalPath);
}

export { setJsonLd, applyPageMeta };

export function usePageMeta(opts: { title: string; description: string; canonicalPath: string; ogImage?: string }) {
  useEffect(() => {
    applyPageMeta(opts);
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.title, opts.description, opts.canonicalPath]);
}

export function BreadcrumbJsonLd({ items }: { items: { label: string; to?: string }[] }) {
  const base = 'https://mangal-burzhuyka.com.ua';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.label,
      ...(it.to ? { item: base + it.to } : {}),
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function CartToast() {
  const { toast } = useCart();
  if (!toast) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] animate-toast" role="status">
      <div className="rounded-lg px-5 py-3 text-[15px] text-white shadow-xl" style={{ backgroundColor: '#1d1a16' }}>
        {toast}
      </div>
    </div>
  );
}
