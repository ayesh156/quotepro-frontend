import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Home,
  Info,
  Lock,
  Mail,
  MapPin,
  Menu,
  Package,
  Phone,
  ShieldCheck,
  ShoppingCart,
  X,
} from 'lucide-react';
import { NavItem } from '../components/navigation/NavItem';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { CartDrawer } from '../components/store/CartDrawer';
import { WhatsAppCheckoutModal } from '../components/store/WhatsAppCheckoutModal';
import { useCart } from '../context/CartContext';
import { useSettings } from '../hooks/useSettings';
import { useAuth } from '../hooks/useAuth';
import { BRAND } from '../config/constants';
import { cn } from '../lib/cn';

const NAV_LINKS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/products', label: 'Products', icon: Package, end: false },
  { to: '/about', label: 'About Us', icon: Info, end: false },
  { to: '/contact', label: 'Contact', icon: Phone, end: false },
];

export default function StoreLayout() {
  const { totalItems, openDrawer } = useCart();
  const { settings } = useSettings();
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const company = settings.company;
  const companyName = company.name || BRAND.name;
  const companyLogo = company.logo || BRAND.logoUrl;
  const companyAddress = company.address || BRAND.address;
  const companyPhone = company.phone || BRAND.phone;
  const companyEmail = company.email || BRAND.email;
  const brandShortName = BRAND.shortName;
  const brandTagline = BRAND.tagline;
  const systemHref = isAuthenticated ? '/system/dashboard' : '/system/login';

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pt-[var(--demo-banner-height,0px)] text-slate-900 dark:bg-[#090d16] dark:text-zinc-100">
      {/* Sticky Storefront Navbar */}
      <header className="sticky top-[var(--demo-banner-height,0px)] z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#0B1E38]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="-ml-1 rounded-xl p-2 text-slate-700 transition hover:bg-slate-100 md:hidden dark:text-slate-200 dark:hover:bg-white/10"
            >
              <Menu size={21} aria-hidden />
            </button>

            <Link to="/" className="flex min-w-0 items-center gap-2.5 transition hover:opacity-90 sm:gap-3">
              <img
                src={companyLogo}
                alt={companyName}
                className="h-9 w-9 shrink-0 rounded-xl bg-white object-contain p-0.5 shadow-sm ring-1 ring-slate-200 sm:h-10 sm:w-10 dark:ring-white/20"
              />
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-extrabold tracking-wide text-[#0F294A] dark:text-white">
                  {brandShortName}
                </span>
                <span className="block truncate text-[10px] font-semibold tracking-wider text-accent-600 sm:text-[11px] dark:text-accent-400">
                  {brandTagline}
                </span>
              </div>
            </Link>
          </div>

          <nav aria-label="Storefront" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-4 py-2 text-sm font-semibold transition',
                    isActive
                      ? 'bg-brand-600/10 text-brand-700 dark:bg-white/10 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open shopping cart"
              className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-brand-300 hover:text-brand-700 sm:px-3 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
            >
              <ShoppingCart size={18} aria-hidden />
              <span className="hidden sm:inline">Cart</span>
              {totalItems > 0 && (
                <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-accent-600 px-1.5 text-[11px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </button>

            <ThemeToggle />

            <Link
              to={systemHref}
              className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0F294A] to-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-brand-900/20 transition hover:from-brand-700 hover:to-accent-600 md:inline-flex"
            >
              <Lock size={14} aria-hidden />
              POS / System Login
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Left Slide-Over Sidebar Drawer (matching /system Deep Navy theme) */}
      <div
        className={cn(
          'fixed inset-0 z-50 pt-[var(--demo-banner-height,0px)] md:hidden',
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Storefront navigation"
        aria-hidden={!mobileOpen}
      >
        <div
          className={cn(
            'absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
        <aside
          className={cn(
            'relative flex h-full w-72 max-w-[82vw] flex-col border-r border-white/10 bg-[#0F294A] text-white shadow-2xl transition-transform duration-300 ease-out',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          {/* Sidebar Header */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex min-w-0 items-center gap-3 rounded-xl text-white transition hover:opacity-90"
            >
              <img
                src={companyLogo}
                alt={companyName}
                className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-0.5 shadow-md ring-1 ring-white/25"
              />
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-bold tracking-wide text-white">{brandShortName}</span>
                <span className="block truncate text-[11px] font-medium tracking-wider text-accent-300">
                  {brandTagline}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation Links */}
          <nav aria-label="Mobile storefront" className="custom-scrollbar flex-1 overflow-y-auto px-4 py-5">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Storefront
            </p>
            <div className="space-y-1">
              {NAV_LINKS.map((link) => (
                <NavItem
                  key={link.to}
                  to={link.to}
                  label={link.label}
                  icon={link.icon}
                  end={link.end}
                  onNavigate={() => setMobileOpen(false)}
                />
              ))}
            </div>
          </nav>

          {/* Sidebar Footer: Quick Cart/Theme + POS / System Login */}
          <div className="space-y-3 border-t border-white/10 p-4">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openDrawer();
                }}
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 transition hover:text-white"
              >
                <ShoppingCart size={16} aria-hidden />
                <span>Cart ({totalItems})</span>
              </button>
              <ThemeToggle />
            </div>

            <Link
              to={systemHref}
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-black/25 transition hover:from-brand-500 hover:to-accent-500"
            >
              <Lock size={15} aria-hidden />
              {isAuthenticated ? 'System Dashboard' : 'POS / System Login'}
            </Link>
          </div>
        </aside>
      </div>

      {/* Main Content */}
      <main className="workspace-bg flex-1">
        <Outlet />
      </main>

      {/* Storefront Footer */}
      <footer className="border-t border-white/10 bg-[#0F294A] text-slate-300">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-3 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={companyLogo}
                alt={companyName}
                className="h-10 w-10 rounded-xl bg-white object-contain p-0.5"
              />
              <div>
                <p className="text-sm font-bold tracking-wide text-white">{companyName}</p>
                <p className="text-xs text-accent-300">{brandTagline}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-300/90">
              Complete HD &amp; 4K surveillance systems, smart Wi-Fi cameras, solar 4G security, and professional islandwide installation.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Quick Links</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/" className="transition hover:text-white">Home</Link>
              </li>
              <li>
                <Link to="/products" className="transition hover:text-white">Shop Cameras &amp; Kits</Link>
              </li>
              <li>
                <Link to="/about" className="transition hover:text-white">About Us</Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-white">Contact &amp; Map</Link>
              </li>
              <li>
                <Link to={systemHref} className="inline-flex items-center gap-1.5 text-accent-300 transition hover:text-white">
                  <ShieldCheck size={14} aria-hidden /> POS / System Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Contact Us</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-accent-400" aria-hidden />
                <span>{companyAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="shrink-0 text-accent-400" aria-hidden />
                <a href={`tel:${companyPhone.replace(/\s+/g, '')}`} className="hover:text-white">
                  {companyPhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-accent-400" aria-hidden />
                <a href={`mailto:${companyEmail}`} className="truncate hover:text-white">
                  {companyEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} {companyName}. All rights reserved.
        </div>
      </footer>

      <CartDrawer />
      <WhatsAppCheckoutModal />
    </div>
  );
}
