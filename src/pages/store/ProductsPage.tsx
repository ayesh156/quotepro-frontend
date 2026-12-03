import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Filter, Search, Shield, Tag, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { Product, StoreFilters } from '../../types/product';
import { ProductCard } from '../../components/store/ProductCard';
import { SearchableSelect, type SearchableSelectOption } from '../../components/ui/SearchableSelect';

const SORT_OPTIONS: SearchableSelectOption[] = [
  { value: 'featured', label: 'Featured First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest Arrivals' },
];

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? 'all');
  const [brand, setBrand] = useState(searchParams.get('brand') ?? 'all');
  const [sort, setSort] = useState(searchParams.get('sort') ?? 'featured');

  const [products, setProducts] = useState<Product[]>([]);
  const [filters, setFilters] = useState<StoreFilters>({ categories: [], brands: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && paramCat !== category) {
      setCategory(paramCat);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    apiFetch<StoreFilters>('/store/filters')
      .then(setFilters)
      .catch(() => setFilters({ categories: [], brands: [] }));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (category && category !== 'all') qs.set('category', category);
    if (brand && brand !== 'all') qs.set('brand', brand);
    if (sort) qs.set('sort', sort);

    apiFetch<Product[]>(`/store/products?${qs.toString()}`)
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category, brand, sort]);

  const categoryOptions: SearchableSelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'All Categories' },
      ...filters.categories.map((c) => ({ value: c, label: c })),
    ],
    [filters.categories],
  );

  const brandOptions: SearchableSelectOption[] = useMemo(
    () => [
      { value: 'all', label: 'All Brands' },
      ...filters.brands.map((b) => ({ value: b, label: b })),
    ],
    [filters.brands],
  );

  const hasActiveFilters = search.trim() !== '' || category !== 'all' || brand !== 'all' || sort !== 'featured';

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setBrand('all');
    setSort('featured');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-accent-400">
          LC Security Catalog
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          CCTV Cameras &amp; Security Equipment
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Filter by category, brand, or keyword and add items directly to your WhatsApp order cart.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="glass-strong mb-8 rounded-3xl p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search camera, SKU, resolution…"
              aria-label="Search products"
              className="w-full rounded-xl border border-slate-200/90 bg-white/90 py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/30 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-100"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <SearchableSelect
            value={category}
            onChange={(val) => setCategory(val || 'all')}
            options={categoryOptions}
            placeholder="All Categories"
            searchPlaceholder="Filter categories…"
            icon={<Filter size={15} />}
            aria-label="Filter by category"
          />

          <SearchableSelect
            value={brand}
            onChange={(val) => setBrand(val || 'all')}
            options={brandOptions}
            placeholder="All Brands"
            searchPlaceholder="Filter brands…"
            icon={<Tag size={15} />}
            aria-label="Filter by brand"
          />

          <SearchableSelect
            value={sort}
            onChange={(val) => setSort(val || 'featured')}
            options={SORT_OPTIONS}
            placeholder="Sort By"
            searchPlaceholder="Search sort order…"
            icon={<ArrowUpDown size={15} />}
            aria-label="Sort products"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{products.length}</strong>{' '}
            {products.length === 1 ? 'product' : 'products'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-accent-600 hover:underline dark:text-accent-400"
            >
              <X size={13} /> Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="glass h-96 animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="glass-strong rounded-3xl p-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5">
            <Shield size={26} />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No matching CCTV products</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Try clearing your search or selecting another category or brand.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
