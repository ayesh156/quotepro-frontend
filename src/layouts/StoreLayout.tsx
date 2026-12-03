import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  ShoppingCart,
  X,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { CartDrawer } from '../components/store/CartDrawer';
import { WhatsAppCheckoutModal } from '../components/store/WhatsAppCheckoutModal';
import { useCart } from '../context/CartContext';
import { useSettings } from '../hooks/useSettings';
import { useAuth } from '../hooks/useAuth';
import { BRAND } from '../config/constants';
import { cn } from '../lib/cn';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export default function StoreLayout() {
  const { totalItems, openDrawer } = useCart();
  const { settings } = useSettings();
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const company = settings.company;
  const companyName = company.name || BRAND.name;
  const companyLogo = company.logo || BRAND.logo;
  const companyAddress = company.address || BRAND.address;
  const companyPhone = company.phone || BRAND.phone;
  const companyEmail = company.email || BRAND.email;
  const systemHref = isAuthenticated ? '/system/dashboard' : '/system/login';

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-zinc-100">
      {/* Sticky Storefront Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#0B1E38]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3 transition hover:opacity-90">
            <img
              src={companyLogo}
              alt={companyName}
              className="h-10 w-10 rounded-xl bg-white object-contain p-0.5 shadow-sm ring-1 ring-slate-200 dark:ring-white/20"
            />
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-wide text-[#0F294A] dark:text-white">
                LC SECURITY
              </span>
              <span className="block text-[11px] font-semibold tracking-wider text-accent-600 dark:text-accent-400">
                CCTV &amp; SOLUTIONS
              </span>
            </div>
          </Link>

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

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open shopping cart"
              className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-brand-300 hover:text-brand-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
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
              className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0F294A] to-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-brand-900/20 transition hover:from-brand-700 hover:to-accent-600 sm:inline-flex"
            >
              <Lock size={14} aria-hidden />
              POS / System Login
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-white/10"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200/80 bg-white px-4 py-4 md:hidden dark:border-white/10 dark:bg-[#0B1E38]">
            <nav className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    cn(
                      'rounded-xl px-3.5 py-2.5 text-sm font-semibold transition',
                      isActive
                        ? 'bg-brand-600/10 text-brand-700 dark:bg-white/10 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <Link
                to={systemHref}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0F294A] to-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-md"
              >
                <Lock size={15} aria-hidden />
                POS / System Login
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="workspace-bg flex-1">
        <Outlet />
      </main>

      {/* Storefront Footer */}
      <footer className="border-t border-white/10 bg-[#0F294A] text-slate-300">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={companyLogo}
                alt={companyName}
                className="h-10 w-10 rounded-xl bg-white object-contain p-0.5"
              />
              <div>
                <p className="text-sm font-bold tracking-wide text-white">{companyName}</p>
                <p className="text-xs text-accent-300">Trusted CCTV &amp; Security Specialists</p>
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
