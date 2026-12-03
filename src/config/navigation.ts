import { FileText, LayoutDashboard, Package, Receipt, Settings, Users, type LucideIcon } from 'lucide-react';

export interface NavEntry {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  /** Which live count to show as a badge. */
  badge?: 'pendingQuotations' | 'clients' | 'unpaidInvoices';
}

export const MAIN_NAV: NavEntry[] = [
  { to: '/system', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/system/quotations', label: 'Quotations', icon: FileText, badge: 'pendingQuotations' },
  { to: '/system/invoices', label: 'Invoices', icon: Receipt, badge: 'unpaidInvoices' },
  { to: '/system/customers', label: 'Customers', icon: Users },
  { to: '/system/products', label: 'Products', icon: Package },
];

export const SECONDARY_NAV: NavEntry[] = [{ to: '/system/settings', label: 'Settings', icon: Settings }];

/** Breadcrumb labels for each route segment. */
export const ROUTE_LABELS: Record<string, string> = {
  system: 'Dashboard',
  dashboard: 'Dashboard',
  quotations: 'Quotations',
  new: 'Create',
  edit: 'Edit',
  customers: 'Customers',
  invoices: 'Invoices',
  products: 'Products',
  settings: 'Settings',
};
