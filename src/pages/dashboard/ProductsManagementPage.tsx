import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  EyeOff,
  Image as ImageIcon,
  Package,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { BRAND } from '../../config/brand';
import type { Product, ProductInput } from '../../types/product';
import { formatLKR } from '../../utils/formatters';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { InputField } from '../../components/ui/InputField';
import { TextAreaField } from '../../components/ui/TextAreaField';
import { Switch } from '../../components/ui/Switch';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { SearchableSelect, type SearchableSelectOption } from '../../components/ui/SearchableSelect';
import { cn } from '../../lib/cn';

const CATEGORY_OPTIONS: SearchableSelectOption[] = [
  { value: 'Indoor Wi-Fi Cameras', label: 'Indoor Wi-Fi Cameras' },
  { value: 'Outdoor Bullet Cameras', label: 'Outdoor Bullet Cameras' },
  { value: '360° PTZ Cameras', label: '360° PTZ Cameras' },
  { value: 'Solar 4G Cameras', label: 'Solar 4G Cameras' },
  { value: 'Complete CCTV Kits', label: 'Complete CCTV Kits' },
  { value: 'Storage & Accessories', label: 'Storage & Accessories' },
  { value: 'CCTV Cameras', label: 'CCTV Cameras' },
];

const BRAND_OPTIONS: SearchableSelectOption[] = [
  { value: 'Hikvision', label: 'Hikvision' },
  { value: 'EZVIZ', label: 'EZVIZ' },
  { value: 'Dahua', label: 'Dahua' },
  { value: 'Imou', label: 'Imou' },
  { value: 'LC Security', label: 'LC Security' },
  { value: 'Sentinel Vision', label: 'Sentinel Vision' },
  { value: 'Western Digital', label: 'Western Digital' },
  { value: 'Seagate', label: 'Seagate' },
  { value: 'TP-Link', label: 'TP-Link' },
];

const STATUS_FILTER_OPTIONS: SearchableSelectOption[] = [
  { value: 'all', label: 'All Products' },
  { value: 'active', label: 'Active in Store' },
  { value: 'inactive', label: 'Hidden / Inactive' },
];

const EMPTY_FORM: ProductInput = {
  name: '',
  slug: '',
  sku: '',
  category: 'Indoor Wi-Fi Cameras',
  brand: 'EZVIZ',
  shortDescription: '',
  specifications: '',
  price: 0,
  comparePrice: null,
  warranty: '1 Year Comprehensive Warranty',
  imageUrl: BRAND.logoUrl,
  stockQty: 10,
  inStock: true,
  isFeatured: false,
  isActive: true,
};

const PAGE_SIZE = 10;

export default function ProductsManagementPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<Product[]>('/products');
      setProducts(data);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'active' && !p.isActive) return false;
      if (statusFilter === 'inactive' && p.isActive) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const categoryFilterOptions = useMemo<SearchableSelectOption[]>(
    () => [{ value: 'all', label: 'All Categories' }, ...CATEGORY_OPTIONS],
    [],
  );

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      category: product.category,
      brand: product.brand,
      shortDescription: product.shortDescription,
      specifications: product.specifications,
      price: product.price,
      comparePrice: product.comparePrice,
      warranty: product.warranty,
      imageUrl: product.imageUrl || BRAND.logoUrl,
      stockQty: product.stockQty,
      inStock: product.inStock,
      isFeatured: product.isFeatured,
      isActive: product.isActive,
    });
    setError('');
    setModalOpen(true);
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900_000) {
      setError('Image must be smaller than 900 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((f) => ({ ...f, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Product name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editing) {
        const updated = await apiFetch<Product>(`/products/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      } else {
        const created = await apiFetch<Product>('/products', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setProducts((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const toggleFlag = async (product: Product, field: 'isFeatured' | 'isActive') => {
    const payload: ProductInput = {
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      category: product.category,
      brand: product.brand,
      shortDescription: product.shortDescription,
      specifications: product.specifications,
      price: product.price,
      comparePrice: product.comparePrice,
      warranty: product.warranty,
      imageUrl: product.imageUrl,
      stockQty: product.stockQty,
      inStock: product.inStock,
      isFeatured: field === 'isFeatured' ? !product.isFeatured : product.isFeatured,
      isActive: field === 'isActive' ? !product.isActive : product.isActive,
    };
    try {
      const updated = await apiFetch<Product>(`/products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch {
      // ignore transient error
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/products/${deleteTarget.id}`, { method: 'DELETE' });
      setProducts((prev) =>
        prev.map((p) => (p.id === deleteTarget.id ? { ...p, isActive: false } : p)),
      );
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="CCTV Product Catalog"
        description="Manage cameras, kits, and accessories displayed on the public storefront."
        actions={
          <Button onClick={openCreate} className="w-full sm:w-auto">
            <Plus size={16} aria-hidden /> Add Product
          </Button>
        }
      />

      {/* Filter Bar */}
      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search product name, SKU, brand…"
              aria-label="Search products"
              className="w-full rounded-xl border border-slate-200/90 bg-white/80 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/30 dark:border-zinc-700/80 dark:bg-zinc-900/75 dark:text-zinc-100"
            />
          </div>

          <SearchableSelect
            value={categoryFilter}
            onChange={(val) => {
              setCategoryFilter(val || 'all');
              setPage(1);
            }}
            options={categoryFilterOptions}
            placeholder="All Categories"
            searchPlaceholder="Filter category…"
            aria-label="Filter by category"
          />

          <SearchableSelect
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val || 'all');
              setPage(1);
            }}
            options={STATUS_FILTER_OPTIONS}
            placeholder="All Products"
            searchPlaceholder="Filter visibility…"
            aria-label="Filter by status"
          />
        </div>
      </Card>

      {/* Catalog List */}
      {loading ? (
        <Card>
          <div className="py-12 text-center text-sm text-slate-500 dark:text-zinc-400">
            Loading CCTV product catalog…
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Package size={28} />}
            title="No products found"
            description="Add your first CCTV camera or security kit to showcase it on the storefront."
            action={
              <Button onClick={openCreate}>
                <Plus size={16} /> Add Product
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {pageItems.map((p) => (
              <Card key={p.id} className="space-y-3">
                <div className="flex items-start gap-3">
                  <img
                    src={p.imageUrl || BRAND.logoUrl}
                    alt={p.name}
                    className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900 dark:text-white">{p.name}</p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      {p.brand} · {p.category}
                    </p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-brand-700 dark:text-brand-300">
                      {formatLKR(p.price)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 font-semibold',
                        p.isActive
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400',
                      )}
                    >
                      {p.isActive ? 'Active' : 'Hidden'}
                    </span>
                    {p.isFeatured && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                      <Edit3 size={14} /> Edit
                    </Button>
                    {p.isActive && (
                      <Button size="sm" variant="outline" onClick={() => setDeleteTarget(p)}>
                        <Trash2 size={14} className="text-rose-600" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table View */}
          <Card flush className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-zinc-400">
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-4 py-3.5">Category / Brand</th>
                    <th className="px-4 py-3.5 text-right">Price (LKR)</th>
                    <th className="px-4 py-3.5 text-center">Stock</th>
                    <th className="px-4 py-3.5 text-center">Storefront</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/10">
                  {pageItems.map((p) => (
                    <tr key={p.id} className="transition hover:bg-slate-50/70 dark:hover:bg-white/5">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl || BRAND.logoUrl}
                            alt={p.name}
                            className="h-12 w-12 shrink-0 rounded-xl bg-white object-contain p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-white/10"
                          />
                          <div className="min-w-0">
                            <p className="max-w-xs truncate font-semibold text-slate-900 dark:text-white">
                              {p.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-zinc-400">
                              {p.sku || p.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-800 dark:text-zinc-200">{p.category}</p>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">{p.brand}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatLKR(p.price)}
                        {p.comparePrice && p.comparePrice > p.price && (
                          <span className="block text-xs font-normal text-slate-400 line-through">
                            {formatLKR(p.comparePrice)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                            p.inStock
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                          )}
                        >
                          {p.inStock ? `${p.stockQty} in stock` : 'Out'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleFlag(p, 'isFeatured')}
                            title={p.isFeatured ? 'Remove from Featured' : 'Mark as Featured'}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition',
                              p.isFeatured
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/5 dark:text-zinc-400',
                            )}
                          >
                            <Sparkles size={12} /> Featured
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleFlag(p, 'isActive')}
                            title={p.isActive ? 'Hide from storefront' : 'Show on storefront'}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition',
                              p.isActive
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400',
                            )}
                          >
                            {p.isActive ? <CheckCircle2 size={12} /> : <EyeOff size={12} />}
                            {p.isActive ? 'Visible' : 'Hidden'}
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            aria-label={`Edit ${p.name}`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 dark:text-zinc-400 dark:hover:bg-white/10"
                          >
                            <Edit3 size={16} />
                          </button>
                          {p.isActive && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              aria-label={`Hide ${p.name}`}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-500/10"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Pagination
            currentPage={currentPage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="products"
          />
        </>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit CCTV Product' : 'Add New CCTV Product'}
        description="Configure pricing, technical specs, warranty, and storefront visibility."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Product Name"
              required
              placeholder="e.g. EZVIZ H6c Pro 2K+ Camera"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <InputField
              label="SKU / Model Code"
              placeholder="e.g. EZ-H6C-PRO-4MP"
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SearchableSelect
              label="Category"
              required
              value={form.category}
              onChange={(val) => setForm((f) => ({ ...f, category: val }))}
              options={CATEGORY_OPTIONS}
            />
            <SearchableSelect
              label="Brand"
              required
              value={form.brand}
              onChange={(val) => setForm((f) => ({ ...f, brand: val }))}
              options={BRAND_OPTIONS}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <InputField
              label="Price (LKR)"
              type="number"
              required
              min={0}
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) || 0 }))}
            />
            <InputField
              label="Compare Price (Optional)"
              type="number"
              min={0}
              placeholder="Original price"
              value={form.comparePrice ?? ''}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  comparePrice: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
            />
            <InputField
              label="Stock Quantity"
              type="number"
              min={0}
              value={form.stockQty}
              onChange={(e) => setForm((f) => ({ ...f, stockQty: Number(e.target.value) || 0 }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Warranty Period"
              placeholder="1 Year Comprehensive Warranty"
              value={form.warranty}
              onChange={(e) => setForm((f) => ({ ...f, warranty: e.target.value }))}
            />
            <InputField
              label="URL Slug (Optional)"
              placeholder="auto-generated-from-name"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            />
          </div>

          {/* Image URL or Upload */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <img
                src={form.imageUrl || BRAND.logoUrl}
                alt="Preview"
                className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-white/10"
              />
              <div className="flex-1 space-y-2">
                <InputField
                  label="Product Image URL"
                  placeholder="/logo.jpg or https://..."
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 self-end rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                <ImageIcon size={14} /> Upload File
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          <TextAreaField
            label="Short Description"
            rows={2}
            placeholder="Brief customer-facing overview…"
            value={form.shortDescription}
            onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
          />

          <TextAreaField
            label="Technical Specifications (One per line, e.g. Resolution: 2K 4MP)"
            rows={4}
            placeholder={'Resolution: 2K+ (2560 × 1440)\nNight Vision: Color Night Vision\nWarranty: 1 Year'}
            value={form.specifications}
            onChange={(e) => setForm((f) => ({ ...f, specifications: e.target.value }))}
          />

          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 p-3.5 sm:grid-cols-3 dark:border-white/10">
            <Switch
              label="In Stock"
              checked={form.inStock}
              onChange={(checked) => setForm((f) => ({ ...f, inStock: checked }))}
            />
            <Switch
              label="Featured"
              checked={form.isFeatured}
              onChange={(checked) => setForm((f) => ({ ...f, isFeatured: checked }))}
            />
            <Switch
              label="Active in Store"
              checked={form.isActive}
              onChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Hide Product from Storefront?"
        message={`"${deleteTarget?.name}" will be marked inactive and hidden from the public storefront. You can re-enable it anytime.`}
        confirmLabel="Hide Product"
      />
    </div>
  );
}
