import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface NavItemProps {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Optional count shown on the right, e.g. pending quotations. */
  badge?: number;
  /** Icon-only mode for the collapsed sidebar (label becomes a tooltip). */
  collapsed?: boolean;
  /** Match the path exactly (use for the dashboard root). */
  end?: boolean;
  onNavigate?: () => void;
}

/** Sidebar link styled for the solid Deep Navy navigation bar. */
export function NavItem({ to, label, icon: Icon, badge, collapsed = false, end, onNavigate }: NavItemProps) {
  const showBadge = badge !== undefined && badge > 0;

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      aria-label={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center rounded-xl text-sm font-medium transition-all',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400',
          collapsed ? 'h-11 w-11 justify-center' : 'gap-3 px-3 py-2.5',
          isActive
            ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/15'
            : 'text-slate-300 hover:bg-white/10 hover:text-white',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && !collapsed && (
            <span className="absolute -left-4 top-1/2 h-6 w-1 rounded-r-full bg-accent-600 -translate-y-1/2" aria-hidden />
          )}
          <Icon
            size={20}
            aria-hidden
            className={cn(
              'shrink-0 transition-colors',
              isActive ? 'text-accent-400' : 'text-slate-400 group-hover:text-white',
            )}
          />
          {!collapsed && <span className="flex-1 truncate">{label}</span>}
          {showBadge && !collapsed && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
                isActive ? 'bg-accent-600 text-white' : 'bg-white/15 text-slate-200',
              )}
            >
              {badge}
            </span>
          )}
          {showBadge && collapsed && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-500 ring-2 ring-[#0F294A]" aria-hidden />
          )}
        </>
      )}
    </NavLink>
  );
}
