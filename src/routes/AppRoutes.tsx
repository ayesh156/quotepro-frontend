import { lazy, Suspense } from 'react';
import { Route, Routes, useParams } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

const StoreLayout = lazy(() => import('../layouts/StoreLayout'));
const DashboardLayout = lazy(() => import('../layouts/DashboardLayout'));

// Public Storefront Pages
const HomePage = lazy(() => import('../pages/store/HomePage'));
const ProductsPage = lazy(() => import('../pages/store/ProductsPage'));
const ProductDetailPage = lazy(() => import('../pages/store/ProductDetailPage'));
const AboutPage = lazy(() => import('../pages/store/AboutPage'));
const ContactPage = lazy(() => import('../pages/store/ContactPage'));

// Admin Auth & /system Management Pages
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage'));
const QuotationsPage = lazy(() => import('../pages/dashboard/QuotationsPage'));
const CreateQuotationPage = lazy(() => import('../pages/dashboard/CreateQuotationPage'));
const QuotationDetailPage = lazy(() => import('../pages/dashboard/QuotationDetailPage'));
const CustomersPage = lazy(() => import('../pages/dashboard/CustomersPage'));
const InvoicesPage = lazy(() => import('../pages/dashboard/InvoicesPage'));
const CreateInvoicePage = lazy(() => import('../pages/dashboard/CreateInvoicePage'));
const InvoiceDetailPage = lazy(() => import('../pages/dashboard/InvoiceDetailPage'));
const ProductsManagementPage = lazy(() => import('../pages/dashboard/ProductsManagementPage'));
const SettingsPage = lazy(() => import('../pages/dashboard/SettingsPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-slate-600 dark:bg-[#090d16] dark:text-zinc-300"
    >
      <span
        aria-hidden
        className="h-9 w-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#0F294A] dark:border-white/15 dark:border-t-accent-500"
      />
      <span className="text-xs font-semibold tracking-wide text-slate-500 dark:text-zinc-400">
        Loading…
      </span>
    </div>
  );
}

/**
 * Dual-surface routing:
 *  • `/` — Public CCTV E-Commerce Storefront + WhatsApp Commerce
 *  • `/system` — Protected POS / Quotation / Invoice / Catalog Management
 */
export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public E-Commerce Storefront */}
        <Route element={<StoreLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:slugOrId" element={<ProductDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* Admin Login */}
        <Route path="/system/login" element={<LoginPage />} />

        {/* Protected Management System under /system */}
        <Route
          path="/system"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="dashboard" element={<DashboardPage />} />

          <Route path="quotations">
            <Route index element={<QuotationsPage />} />
            <Route path="new" element={<CreateQuotationPage />} />
            <Route path=":id" element={<QuotationDetailPage />} />
            <Route path=":id/edit" element={<EditQuotationRoute />} />
          </Route>

          <Route path="invoices">
            <Route index element={<InvoicesPage />} />
            <Route path="new" element={<CreateInvoicePage />} />
            <Route path=":id" element={<InvoiceDetailPage />} />
            <Route path=":id/edit" element={<EditInvoiceRoute />} />
          </Route>

          <Route path="customers" element={<CustomersPage />} />
          <Route path="products" element={<ProductsManagementPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

/** Keyed by id so the form resets when moving from one quotation's edit page to another. */
function EditQuotationRoute() {
  const { id } = useParams();
  return <CreateQuotationPage key={id} />;
}

function EditInvoiceRoute() {
  const { id } = useParams();
  return <CreateInvoicePage key={id} />;
}
