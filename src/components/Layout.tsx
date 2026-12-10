import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { settingsFor, categoriesFor } from '@/data/content';
import { useI18n, langPath } from '@/i18n-context';
import { useCart } from '@/cart';
import { LogoMark, PhoneIcon } from '@/components/ui';

export function Layout({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const categories = categoriesFor(lang);
  return (
    <>
      <Header categories={categories} />
      <main>{children}</main>
      <Footer categories={categories} />
      <FloatingCall />
    </>
  );
}

function Header({ categories }: { categories: ReturnType<typeof categoriesFor> }) {
  const { count } = useCart();
  const { lang, t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const settings = settingsFor(lang);
  const lp = (p: string) => langPath(lang, p);

  useEffect(() => {
    const close = () => setMenuOpen(false);
    if (menuOpen) {
      document.addEventListener('click', close);
      return () => document.removeEventListener('click', close);
    }
  }, [menuOpen]);

  const stripped = location.pathname.replace(/^\/(uk|ru)(?=\/|$)/, '') || '/';
  const other: typeof lang = lang === 'uk' ? 'ru' : 'uk';
  const otherHref = langPath(other, stripped);

  // Общий размер квадратных кнопок: 40px на телефоне, 44px от sm
  const iconBtn = 'shrink-0 inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-lg border transition-colors hover:border-[#c2410c] hover:text-[#c2410c]';

  return (
    <header className="sticky top-0 z-40 border-b" style={{ borderColor: 'var(--c-border)', backgroundColor: 'rgba(250, 247, 242, 0.92)', backdropFilter: 'blur(10px)' }}>
      <div className="container-p flex items-center gap-2 sm:gap-4 xl:gap-6 py-2 sm:py-3">
        <Link to={lp('/')} className="min-w-0 overflow-hidden" aria-label={settings.site.name}>
          <LogoMark text={settings.site.logoText} />
        </Link>

        <nav className="hidden lg:flex items-center gap-1 text-[15px]" aria-label="Main menu">
          {categories.map((cat) => (
            <Link key={cat.slug} to={lp(`/cat/${cat.slug}/`)} className="px-2 xl:px-3 py-2 rounded-md whitespace-nowrap hover:bg-black/5 transition-colors">
              {cat.name}
            </Link>
          ))}
        </nav>

        <div className="ml-auto shrink-0 flex items-center gap-1.5 sm:gap-3">
          <a
            href={`tel:${settings.site.phoneRaw}`}
            className="hidden sm:flex lg:hidden xl:flex items-center gap-2 whitespace-nowrap text-[15px] font-medium hover:text-[#c2410c] transition-colors"
          >
            <PhoneIcon width={17} height={17} />
            {settings.site.phone}
          </a>
          {/* Уже 400px кнопку скрываем: есть плавающая кнопка звонка */}
          <button
            type="button"
            onClick={() => setCallModalOpen(true)}
            className="btn-primary max-[399px]:!hidden shrink-0 inline-flex items-center justify-center gap-2 whitespace-nowrap !p-0 w-10 h-10 sm:w-11 sm:h-11 md:w-auto md:!px-4 lg:w-11 lg:!px-0 xl:w-auto xl:!px-4 text-sm"
            aria-label={t.orderCall}
          >
            <PhoneIcon width={16} height={16} />
            <span className="hidden md:inline lg:hidden xl:inline">{t.orderCall}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(otherHref)}
            className={`${iconBtn} text-sm font-semibold uppercase`}
            style={{ borderColor: 'var(--c-border)' }}
            aria-label="Switch language"
          >
            {other === 'ru' ? 'RU' : 'UA'}
          </button>
          <button
            type="button"
            className={`${iconBtn} relative`}
            style={{ borderColor: 'var(--c-border)' }}
            aria-label={t.cart}
            onClick={() => navigate(lp('/cart/'))}
          >
            <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {count > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#c2410c] text-white text-xs font-semibold flex items-center justify-center">
                {count}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`${iconBtn} lg:!hidden`}
            style={{ borderColor: 'var(--c-border)' }}
            aria-label="Menu"
            aria-expanded={menuOpen}
            onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
          >
            <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              {menuOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="lg:hidden border-t max-h-[calc(100dvh-4rem)] overflow-y-auto" style={{ borderColor: 'var(--c-border)' }} aria-label="Mobile menu">
          <div className="container-p py-2 flex flex-col">
            {categories.map((cat) => (
              <Link key={cat.slug} to={lp(`/cat/${cat.slug}/`)} className="px-2 py-3 border-b last:border-b-0" style={{ borderColor: 'var(--c-border)' }}>
                {cat.name}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

function setCallModalOpen(_open: boolean) {
  // dispatched via custom event so the floating button and header share one modal
  document.dispatchEvent(new CustomEvent('open-order-call'));
  void _open;
}

function Footer({ categories }: { categories: ReturnType<typeof categoriesFor> }) {
  const { lang, t } = useI18n();
  const settings = settingsFor(lang);
  const { site } = settings;
  const lp = (p: string) => langPath(lang, p);
  return (
    <footer className="mt-16 border-t" style={{ borderColor: 'var(--c-border)', backgroundColor: '#1d1a16', color: '#e9e4da' }}>
      <div className="container-p py-12 grid gap-10 md:grid-cols-3">
        <div>
          <LogoMark text={site.logoText} />
          <p className="mt-3 text-sm leading-relaxed" style={{ color: '#a8a093' }}>{settings.footer.about}</p>
        </div>
        <div>
          <h3 className="text-sm uppercase tracking-wider mb-3" style={{ color: '#a8a093' }}>{settings.footer.categoriesTitle}</h3>
          <ul className="space-y-4 text-[15px]">
            {categories.map((cat) => (
              <li key={cat.slug}>
                <Link to={lp(`/cat/${cat.slug}/`)} className="hover:text-white transition-colors font-medium">{cat.name}</Link>
                {cat.subcategories.length > 0 && (
                  <ul className="mt-2 space-y-1.5 text-sm" style={{ color: '#c9c2b5' }}>
                    {cat.subcategories.map((sub) => (
                      <li key={sub.slug}>
                        <Link to={lp(`/cat/${cat.slug}/${sub.slug}/`)} className="hover:text-white transition-colors">{sub.name}</Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
            <li><Link to={lp('/catalog/')} className="hover:text-white transition-colors">{t.allProducts}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm uppercase tracking-wider mb-3" style={{ color: '#a8a093' }}>{settings.footer.infoTitle}</h3>
          <ul className="space-y-2 text-[15px]">
            <li><Link to={lp('/dostavka-ta-oplata/')} className="hover:text-white transition-colors">{settings.infoLinks.delivery.label}</Link></li>
            <li><Link to={lp('/obmin-i-povernennya/')} className="hover:text-white transition-colors">{settings.infoLinks.returns.label}</Link></li>
            <li><Link to={lp('/kontakty/')} className="hover:text-white transition-colors">{settings.infoLinks.contacts.label}</Link></li>
            <li><Link to={lp('/vidguky/')} className="hover:text-white transition-colors">{t.reviews}</Link></li>
            <li><Link to={lp('/cart/')} className="hover:text-white transition-colors">{t.cart}</Link></li>
          </ul>
          <h3 className="text-sm uppercase tracking-wider mb-3 mt-8" style={{ color: '#a8a093' }}>{settings.footer.contactsTitle}</h3>
          <ul className="space-y-2 text-[15px]">
            <li><a href={`tel:${site.phoneRaw}`} className="font-medium hover:text-white transition-colors">{site.phone}</a></li>
            <li><a href={`mailto:${site.email}`} className="hover:text-white transition-colors">{site.email}</a></li>
            <li><a href={site.telegram} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Telegram</a></li>
            <li><a href={site.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Instagram</a></li>
            <li className="text-sm" style={{ color: '#a8a093' }}>{site.schedule}</li>
          </ul>
        </div>
      </div>
      <div className="border-t py-5 text-center text-sm" style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#a8a093' }}>
        © {new Date().getFullYear()} {site.name}. Усі права захищено.
      </div>
    </footer>
  );
}

function FloatingCall() {
  const [callOpen, setCallOpen] = useState(false);
  useEffect(() => {
    const handler = () => setCallOpen(true);
    document.addEventListener('open-order-call', handler);
    return () => document.removeEventListener('open-order-call', handler);
  }, []);
  return (
    <>
      <button
        type="button"
        aria-label="Замовити дзвінок"
        onClick={() => setCallOpen(true)}
        className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg transition-transform hover:scale-105"
        style={{ backgroundColor: '#c2410c', boxShadow: '0 10px 25px rgba(194,65,12,0.4)' }}
      >
        <span className="absolute inset-0 rounded-full animate-ping" style={{ backgroundColor: 'rgba(194,65,12,0.35)' }} />
        <PhoneIcon width={22} height={22} />
      </button>
      {callOpen && <OrderCallModal onClose={() => setCallOpen(false)} />}
    </>
  );
}

function OrderCallModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!phone.trim()) { setError(t.errPhone); return; }
    setSending(true);
    try {
      const { submitOrder } = await import('@/api');
      await submitOrder({
        items: [],
        total: 0,
        fullName: name.trim() || t.callRequest,
        phone: phone.trim(),
        city: '—',
        warehouse: '—',
        comment: t.callRequest,
      });
      setDone(true);
    } catch {
      setError(t.errSubmit);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={t.orderCall}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative card w-full max-w-md p-6 animate-fade-up">
        <button type="button" onClick={onClose} className="absolute top-3 right-3 w-9 h-9 rounded-md hover:bg-black/5 flex items-center justify-center" aria-label="Close">✕</button>
        {done ? (
          <div className="text-center py-6">
            <div className="mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: 'rgba(21,128,61,0.12)', color: 'var(--c-success)' }}>
              <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
            </div>
            <h2 className="text-xl mb-2">{t.thanks}</h2>
            <p className="text-[15px]" style={{ color: 'var(--c-muted)' }}>{t.weWillCall}</p>
          </div>
        ) : (
          <>
            <h2 className="text-xl mb-1">{t.orderCall}</h2>
            <p className="text-sm mb-4" style={{ color: 'var(--c-muted)' }}>{t.orderCallDesc}</p>
            <form onSubmit={submit} className="space-y-3">
              <input className="input" placeholder={`${t.yourName} (${t.optional})`} value={name} onChange={(e) => setName(e.target.value)} />
              <div>
                <input
                  className={`input ${error && !phone.trim() ? 'input-error' : ''}`}
                  placeholder="Номер телефону *"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                {error && <p className="field-error">{error}</p>}
              </div>
              <button type="submit" className="btn-primary w-full" disabled={sending}>
                {sending ? t.sending : t.callMe}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
