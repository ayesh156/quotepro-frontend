import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, RotateCcw, Store } from 'lucide-react';
import { IS_DEMO_MODE } from '../config/brand';
import { STORAGE_KEYS } from '../config/constants';
import { resetDemoStore } from '../demo/mockApi';
import { useAppData } from '../hooks/useAppData';
import { useSettings } from '../hooks/useSettings';
import { cn } from '../lib/cn';

/**
 * Compact single-line top-fixed Demo Banner rendered when `VITE_DEMO_MODE=true`.
 * Measures its live height via `ResizeObserver` into `--demo-banner-height`
 * on `document.documentElement` so layouts offset cleanly without overlap.
 */
export function DemoBanner() {
  const bannerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const { refreshData } = useAppData();
  const { refreshSettings } = useSettings();
  const [resetting, setResetting] = useState(false);

  const isSystem = location.pathname.startsWith('/system');

  useEffect(() => {
    if (!IS_DEMO_MODE) {
      document.documentElement.style.setProperty('--demo-banner-height', '0px');
      return;
    }

    const el = bannerRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = el.getBoundingClientRect().height;
      document.documentElement.style.setProperty('--demo-banner-height', `${Math.ceil(h)}px`);
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);

    return () => {
      observer.disconnect();
      document.documentElement.style.setProperty('--demo-banner-height', '0px');
    };
  }, []);

  if (!IS_DEMO_MODE) return null;

  const handleReset = async () => {
    setResetting(true);
    try {
      localStorage.removeItem(STORAGE_KEYS.settings);
      localStorage.removeItem(STORAGE_KEYS.data);
      resetDemoStore();
      await Promise.all([refreshSettings(), refreshData()]);
      window.location.reload();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      ref={bannerRef}
      role="region"
      aria-label="Live Demo Controls"
      className="fixed left-0 right-0 top-0 z-[90] border-b border-white/15 bg-gradient-to-r from-[#09182D] via-[#0F294A] to-[#1E3A8A] text-xs text-white shadow-md print:hidden"
    >
      <div className="mx-auto flex min-h-[38px] max-w-7xl items-center justify-between gap-2 whitespace-nowrap px-3 py-1.5">
        {/* Left: Glowing Live Demo Pill + Compact Title */}
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/30">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden />
            LIVE DEMO
          </span>
          <span className="truncate font-medium text-slate-100">
            QuotePro Live Demo by <span className="font-semibold text-white">Nebula Infinite</span>
          </span>
        </div>

        {/* Right: Surface Toggle & Reset Demo */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            className="inline-flex items-center rounded-lg bg-black/25 p-0.5 ring-1 ring-white/10"
            role="group"
            aria-label="Surface switcher"
          >
            <Link
              to="/"
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition',
                !isSystem ? 'bg-white text-[#0F294A] shadow-sm' : 'text-slate-200 hover:text-white',
              )}
            >
              <Store size={12} aria-hidden />
              Storefront
            </Link>
            <Link
              to="/system"
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition',
                isSystem ? 'bg-white text-[#0F294A] shadow-sm' : 'text-slate-200 hover:text-white',
              )}
            >
              <LayoutDashboard size={12} aria-hidden />
              Admin POS
            </Link>
          </div>

          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            <RotateCcw size={11} className={cn(resetting && 'animate-spin')} aria-hidden />
            <span className="hidden sm:inline">Reset Demo</span>
            <span className="sm:hidden">Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
