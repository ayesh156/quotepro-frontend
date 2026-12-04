import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, ExternalLink, KeyRound, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Settings, TriangleAlert, X } from 'lucide-react';
import { NavItem } from '../components/navigation/NavItem';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { MAIN_NAV, ROUTE_LABELS, SECONDARY_NAV, type NavEntry } from '../config/navigation';
import { BRAND, STORAGE_KEYS } from '../config/constants';
import { useAppData } from '../hooks/useAppData';
import { useSettings } from '../hooks/useSettings';
import { useAuth } from '../hooks/useAuth';
import { readStorage, writeStorage } from '../lib/storage';
import { cn } from '../lib/cn';

function initials(name: string): string {
  return (
    name
      .replace(/\(.*?\)/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'LC'
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link
      to="/system"
      className="flex items-center gap-3 rounded-xl text-white transition hover:opacity-90"
      aria-label={`${BRAND.name} dashboard`}
    >
      <img
        src={BRAND.logoUrl}
        alt={BRAND.name}
        className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-0.5 shadow-md ring-1 ring-white/25"
      />
      {!collapsed && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-bold tracking-wide text-white">{BRAND.shortName}</span>
          <span className="block truncate text-[11px] font-medium tracking-wider text-accent-300">{BRAND.tagline}</span>
        </span>
      )}
    </Link>
  );
}

/** Avatar button with the signed-in admin's details, settings and sign out. */
function ProfileMenu({ companyName, logo }: { companyName: string; logo: string | null }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  const itemClass =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-3 rounded-full p-0.5 transition hover:bg-slate-100 sm:pr-2 dark:hover:bg-white/10"
      >
        {logo ? (
          <img src={logo} alt="" className="h-9 w-9 rounded-full bg-white object-contain ring-2 ring-brand-600/20 dark:ring-white/20" />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-700 to-accent-600 text-sm font-semibold text-white ring-2 ring-white dark:ring-zinc-800">
            {initials(companyName)}
          </span>
        )}
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-semibold text-slate-800 dark:text-zinc-100">{user?.name ?? 'Admin'}</span>
          <span className="block max-w-[11rem] truncate text-xs text-slate-500 dark:text-zinc-400">{companyName}</span>
        </span>
        <ChevronDown size={16} className="hidden text-slate-400 sm:block" aria-hidden />
      </button>

      {open && (
        <div role="menu" className="glass-strong absolute right-0 z-30 mt-2 w-60 animate-slide-down rounded-xl p-1.5">
          <div className="border-b border-slate-200/70 px-3 pb-2.5 pt-1.5 dark:border-zinc-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100">{user?.name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-zinc-400">{user?.email}</p>
          </div>
          <div className="py-1">
            <button type="button" role="menuitem" className={itemClass} onClick={() => go('/system/settings')}>
              <Settings size={16} aria-hidden /> Settings
            </button>
            <button type="button" role="menuitem" className={itemClass} onClick={() => go('/system/settings?tab=security')}>
              <KeyRound size={16} aria-hidden /> Change password
            </button>
          </div>
          <div className="border-t border-slate-200/70 pt-1 dark:border-zinc-800">
            <button
              type="button"
              role="menuitem"
              className={cn(itemClass, 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10')}
              onClick={() => {
                logout();
                navigate('/system/login', { replace: true });
              }}
            >
              <LogOut size={16} aria-hidden /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface SidebarContentProps {
  collapsed: boolean;
  badges: Record<NonNullable<NavEntry['badge']>, number>;
  onNavigate?: () => void;
}

function SidebarContent({ collapsed, badges, onNavigate }: SidebarContentProps) {
  const renderItem = (item: NavEntry) => (
    <NavItem
      key={item.to}
      to={item.to}
      label={item.label}
      icon={item.icon}
      end={item.end}
      badge={item.badge ? badges[item.badge] : undefined}
      collapsed={collapsed}
      onNavigate={onNavigate}
    />
  );

  return (
    <nav aria-label="Main" className={cn('custom-scrollbar flex-1 overflow-y-auto py-5', collapsed ? 'px-3' : 'px-4')}>
      {!collapsed && (
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Menu</p>
      )}
      <div className={cn('space-y-1', collapsed && 'flex flex-col items-center')}>{MAIN_NAV.map(renderItem)}</div>
      <div className={cn('mt-6 space-y-1 border-t border-white/10 pt-6', collapsed && 'flex flex-col items-center')}>
        {SECONDARY_NAV.map(renderItem)}
      </div>
    </nav>
  );
}

/**
 * App shell:
 *  • Solid Deep Navy (#0F294A) sidebar and solid elevated top navbar (never behind bg-image)
 *  • Main workspace (<main>) styled with .workspace-bg (bg-image.jpg + readability scrim)
 */
export default function DashboardLayout() {
  const location = useLocation();
  const { quotations, clients, invoices } = useAppData();
  const { settings } = useSettings();
  const { usingDefaultPassword } = useAuth();

  const [collapsed, setCollapsed] = useState<boolean>(() => readStorage(STORAGE_KEYS.sidebarCollapsed, false));
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => writeStorage(STORAGE_KEYS.sidebarCollapsed, collapsed), [collapsed]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  const badges = useMemo(
    () => ({
      pendingQuotations: quotations.filter((q) => q.status === 'pending').length,
      clients: clients.length,
      unpaidInvoices: invoices.filter((i) => i.status !== 'paid').length,
    }),
    [quotations, clients, invoices],
  );

  const crumbs = useMemo(() => {
    const segments = location.pathname.split('/').filter(Boolean);
    if (segments.length <= 1) return [{ label: 'Dashboard', to: '/system' }];
    return segments.map((segment, i) => {
      const quote =
        segments[0] === 'system' && segments[1] === 'quotations' && i === 2
          ? quotations.find((q) => q.id === segment)
          : undefined;
      return {
        label: quote?.quoteNumber ?? ROUTE_LABELS[segment] ?? segment,
        to: '/' + segments.slice(0, i + 1).join('/'),
      };
    });
  }, [location.pathname, quotations]);

  const companyName = settings.company.name || BRAND.name;

  return (
    <div className="app-shell flex min-h-screen pt-[var(--demo-banner-height,0px)] text-slate-900 dark:text-zinc-100 print:block print:bg-white print:m-0 print:p-0">
      {/* Solid Deep Navy desktop sidebar — isolated from workspace background */}
      <aside
        className={cn(
          'no-print sticky top-[var(--demo-banner-height,0px)] z-30 hidden h-[calc(100vh-var(--demo-banner-height,0px))] shrink-0 flex-col border-r border-white/10 bg-[#0F294A] text-white shadow-xl transition-[width] duration-300 md:flex print:hidden',
          collapsed ? 'w-[76px]' : 'w-64',
        )}
      >
        <div className={cn('flex h-16 shrink-0 items-center border-b border-white/10', collapsed ? 'justify-center' : 'px-5')}>
          <Brand collapsed={collapsed} />
        </div>
        <SidebarContent collapsed={collapsed} badges={badges} />
        <div className={cn('border-t border-white/10 p-3', collapsed && 'flex justify-center')}>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex items-center gap-3 rounded-xl text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white',
              collapsed ? 'h-11 w-11 justify-center' : 'w-full px-3 py-2.5',
            )}
          >
            {collapsed ? <PanelLeftOpen size={20} aria-hidden /> : <PanelLeftClose size={20} aria-hidden />}
            {!collapsed && 'Collapse'}
          </button>
        </div>
      </aside>

      {/* Mobile solid Deep Navy drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 pt-[var(--demo-banner-height,0px)] md:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 animate-fade-in bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-hidden />
          <aside className="relative flex h-full w-72 max-w-[85vw] animate-slide-in-left flex-col bg-[#0F294A] text-white shadow-2xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
              <Brand collapsed={false} />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <SidebarContent collapsed={false} badges={badges} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col print:block print:m-0 print:p-0">
        {/* Solid top navigation bar — isolated from workspace background */}
        <header className="no-print sticky top-[var(--demo-banner-height,0px)] z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 shadow-sm sm:px-6 md:px-8 dark:border-white/10 dark:bg-[#0B1E38] print:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="-ml-1 rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-white/10"
            >
              <Menu size={20} />
            </button>
            <nav aria-label="Breadcrumb" className="min-w-0">
              <ol className="flex items-center gap-1.5 text-sm font-medium">
                {crumbs.map((crumb, i) => {
                  const last = i === crumbs.length - 1;
                  return (
                    <li key={crumb.to} className={cn('flex min-w-0 items-center gap-1.5', !last && 'hidden sm:flex')}>
                      {i > 0 && <ChevronRight size={14} className="hidden shrink-0 text-slate-300 sm:block dark:text-slate-600" aria-hidden />}
                      {last ? (
                        <span aria-current="page" className="truncate font-semibold text-slate-900 dark:text-white">
                          {crumb.label}
                        </span>
                      ) : (
                        <Link to={crumb.to} className="truncate text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
                          {crumb.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 sm:inline-flex dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <ExternalLink size={13} aria-hidden />
              Storefront
            </Link>
            <ThemeToggle />
            <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block dark:bg-white/15" aria-hidden />
            <ProfileMenu companyName={companyName} logo={settings.company.logo ?? BRAND.logoUrl} />
          </div>
        </header>

        {/* Main workspace container with bg-image.jpg + readability scrim */}
        <main className="workspace-bg flex-1 px-2.5 py-4 sm:px-5 sm:py-6 md:px-8 md:py-8 print:bg-white print:bg-none print:m-0 print:p-0">
          <div className="relative z-10 mx-auto w-full max-w-7xl print:max-w-none print:m-0 print:p-0">
            {usingDefaultPassword && (
              <div role="status" className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/95 px-4 py-3 text-sm text-amber-800 shadow-md sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-950/90 dark:text-amber-200 print:hidden">
                <span className="flex items-center gap-2">
                  <TriangleAlert size={18} className="shrink-0" aria-hidden />
                  You're still using the default admin password.
                </span>
                <Link to="/system/settings?tab=security" className="font-semibold underline underline-offset-2 hover:no-underline">
                  Change it now
                </Link>
              </div>
            )}
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
