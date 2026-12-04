import { Route, Routes, useParams } from 'react-router-dom';
import StoreLayout from '../layouts/StoreLayout';
import HomePage from '../pages/store/HomePage';
import ProductsPage from '../pages/store/ProductsPage';
import ProductDetailPage from '../pages/store/ProductDetailPage';
import AboutPage from '../pages/store/AboutPage';
import ContactPage from '../pages/store/ContactPage';
import DashboardLayout from '../layouts/DashboardLayout';
import DashboardPage from '../pages/dashboard/DashboardPage';
import QuotationsPage from '../pages/dashboard/QuotationsPage';
import CreateQuotationPage from '../pages/dashboard/CreateQuotationPage';
import QuotationDetailPage from '../pages/dashboard/QuotationDetailPage';
import CustomersPage from '../pages/dashboard/CustomersPage';
import InvoicesPage from '../pages/dashboard/InvoicesPage';
import CreateInvoicePage from '../pages/dashboard/CreateInvoicePage';
import InvoiceDetailPage from '../pages/dashboard/InvoiceDetailPage';
import ProductsManagementPage from '../pages/dashboard/ProductsManagementPage';
import SettingsPage from '../pages/dashboard/SettingsPage';
import NotFoundPage from '../pages/NotFoundPage';
import LoginPage from '../pages/auth/LoginPage';
import { ProtectedRoute } from './ProtectedRoute';

/**
 * Dual-surface routing:
 *  • `/` — Public CCTV E-Commerce Storefront + WhatsApp Commerce
 *  • `/system` — Protected POS / Quotation / Invoice / Catalog Management
 */
export default function AppRoutes() {
  return (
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
