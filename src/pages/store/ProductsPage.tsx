import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Filter, Search, Shield, Tag, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { BRAND } from '../../config/brand';
import type { Product, StoreFilters } from '../../types/product';
import { ProductCard } from '../../components/store/ProductCard';
import { Pagination } from '../../components/ui/Pagination';
import { SearchableSelect, type SearchableSelectOption } from '../../components/ui/SearchableSelect';

const PAGE_SIZE = 12;

const SORT_OPTIONS: SearchableSelectOption[] = [
  { value: 'featured', label: 'Featured First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest Arrivals' },
];

interface PaginatedProductsResponse {
  data: Product[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

function parsePageParam(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const catalogRef = useRef<HTMLDivElement>(null);

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? 'all');
  const [brand, setBrand] = useState(searchParams.get('brand') ?? 'all');
  const [sort, setSort] = useState(searchParams.get('sort') ?? 'featured');
  const [page, setPage] = useState(() => parsePageParam(searchParams.get('page')));

  const [products, setProducts] = useState<Product[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [filters, setFilters] = useState<StoreFilters>({ categories: [], brands: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const paramCat = searchParams.get('category') ?? 'all';
    const paramPage = parsePageParam(searchParams.get('page'));
    if (paramCat !== category) setCategory(paramCat);
    if (paramPage !== page) setPage(paramPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const updatePageParam = (nextPage: number) => {
    setPage(nextPage);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextPage <= 1) next.delete('page');
        else next.set('page', String(nextPage));
        return next;
      },
      { replace: false },
    );
  };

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
    qs.set('page', String(page));
    qs.set('limit', String(PAGE_SIZE));

    apiFetch<PaginatedProductsResponse | Product[]>(`/store/products?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res)) {
          setProducts(res);
          setTotalItems(res.length);
        } else {
          setProducts(res.data);
          setTotalItems(res.pagination.total);
        }
      })
      .catch(() => {
        if (active) {
          setProducts([]);
          setTotalItems(0);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category, brand, sort, page]);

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
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-2.5 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-accent-400">
          {BRAND.shortName} Catalog
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          CCTV Cameras &amp; Security Equipment
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Filter by category, brand, or keyword and add items directly to your WhatsApp order cart.
        </p>
      </div>

      {/* Filter Bar */}
      <div ref={catalogRef} className="glass-strong mb-8 scroll-mt-20 rounded-3xl p-4 sm:p-5">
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
              onChange={(e) => {
                setSearch(e.target.value);
                if (page !== 1) updatePageParam(1);
              }}
              placeholder="Search camera, SKU, resolution…"
              aria-label="Search products"
              className="w-full rounded-xl border border-slate-200/90 bg-white/90 py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/30 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-100"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  if (page !== 1) updatePageParam(1);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <SearchableSelect
            value={category}
            onChange={(val) => {
              const nextCat = val || 'all';
              setCategory(nextCat);
              setPage(1);
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (nextCat === 'all') next.delete('category');
                else next.set('category', nextCat);
                next.delete('page');
                return next;
              });
            }}
            options={categoryOptions}
            placeholder="All Categories"
            searchPlaceholder="Filter categories…"
            icon={<Filter size={15} />}
            aria-label="Filter by category"
          />

          <SearchableSelect
            value={brand}
            onChange={(val) => {
              setBrand(val || 'all');
              if (page !== 1) updatePageParam(1);
            }}
            options={brandOptions}
            placeholder="All Brands"
            searchPlaceholder="Filter brands…"
            icon={<Tag size={15} />}
            aria-label="Filter by brand"
          />

          <SearchableSelect
            value={sort}
            onChange={(val) => {
              setSort(val || 'featured');
              if (page !== 1) updatePageParam(1);
            }}
            options={SORT_OPTIONS}
            placeholder="Sort By"
            searchPlaceholder="Search sort order…"
            icon={<ArrowUpDown size={15} />}
            aria-label="Sort products"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{totalItems}</strong>{' '}
            {totalItems === 1 ? 'product' : 'products'}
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
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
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
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <Pagination
            currentPage={page}
            totalItems={totalItems}
            pageSize={PAGE_SIZE}
            onPageChange={updatePageParam}
            itemLabel="products"
            scrollTargetRef={catalogRef}
          />
        </div>
      )}
    </div>
  );
}
