import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Tag,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { BRAND } from '../../config/brand';
import type { Product } from '../../types/product';
import { ProductCard } from '../../components/store/ProductCard';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../hooks/useSettings';
import { formatLKR } from '../../utils/formatters';
import { buildWhatsAppLink, formatSingleProductWhatsAppMessage } from '../../utils/whatsapp';
import { cn } from '../../lib/cn';

export default function ProductDetailPage() {
  const { slugOrId } = useParams();
  const { addItem } = useCart();
  const { settings } = useSettings();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const ownerPhone = settings.company.whatsappNumber || settings.company.phone;

  useEffect(() => {
    if (!slugOrId) return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    setQty(1);

    apiFetch<Product>(`/store/products/${encodeURIComponent(slugOrId)}`)
      .then((item) => {
        if (!active) return;
        setProduct(item);
        return apiFetch<Product[]>(`/store/products?category=${encodeURIComponent(item.category)}`).then(
          (list) => {
            if (active) {
              setRelated(list.filter((p) => p.id !== item.id).slice(0, 3));
            }
          },
        );
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slugOrId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-2.5 py-12 sm:px-6 lg:px-8">
        <div className="glass h-[480px] animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto max-w-3xl px-2.5 py-16 text-center">
        <div className="glass-strong rounded-3xl p-10">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Product Not Found</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
            This product may have been removed or is currently unavailable.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft size={16} /> Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const specLines = product.specifications
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const whatsappUrl = buildWhatsAppLink(
    ownerPhone,
    formatSingleProductWhatsAppMessage({
      name: product.name,
      sku: product.sku,
      price: product.price,
      warranty: product.warranty,
      quantity: qty,
    }),
  );

  return (
    <div className="mx-auto max-w-7xl px-2.5 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link
        to="/products"
        className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
      >
        <ArrowLeft size={14} aria-hidden /> Back to Products
      </Link>

      <div className="glass-strong overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Product Visual */}
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-slate-100/90 p-6 dark:bg-slate-900/90">
            <img
              src={product.imageUrl || BRAND.logoUrl}
              alt={product.name}
              className="max-h-full max-w-full object-contain"
            />
            <span className="absolute left-4 top-4 rounded-xl bg-[#0F294A] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              {product.brand}
            </span>
          </div>

          {/* Product Details */}
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-lg bg-brand-600/10 px-2.5 py-1 font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                <Tag size={12} aria-hidden /> {product.category}
              </span>
              {product.sku && (
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-slate-600 dark:bg-white/10 dark:text-zinc-300">
                  SKU: {product.sku}
                </span>
              )}
              <span
                className={cn(
                  'rounded-lg px-2.5 py-1 font-semibold',
                  product.inStock
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                )}
              >
                {product.inStock ? `In Stock (${product.stockQty} available)` : 'Out of Stock'}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-black tracking-tight text-slate-900 tabular-nums dark:text-white">
                {formatLKR(product.price)}
              </span>
              {product.comparePrice && product.comparePrice > product.price && (
                <span className="text-base text-slate-400 line-through tabular-nums dark:text-zinc-500">
                  {formatLKR(product.comparePrice)}
                </span>
              )}
            </div>

            <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck size={17} aria-hidden />
              <span>{product.warranty}</span>
            </div>

            {product.shortDescription && (
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                {product.shortDescription}
              </p>
            )}

            {/* Technical Specs */}
            {specLines.length > 0 && (
              <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Technical Specifications
                </h2>
                <ul className="space-y-2 text-sm">
                  {specLines.map((line, idx) => {
                    const colonIdx = line.indexOf(':');
                    const key = colonIdx > -1 ? line.slice(0, colonIdx).trim() : null;
                    const val = colonIdx > -1 ? line.slice(colonIdx + 1).trim() : line;
                    return (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2
                          size={15}
                          className="mt-0.5 shrink-0 text-brand-600 dark:text-brand-400"
                          aria-hidden
                        />
                        <span className="text-slate-700 dark:text-zinc-200">
                          {key && <strong className="font-semibold">{key}: </strong>}
                          {val}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Quantity & Actions */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex w-fit items-center rounded-xl border border-slate-200 bg-white dark:border-zinc-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white"
                >
                  <Minus size={16} />
                </button>
                <span className="min-w-[2.75rem] text-center text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="p-3 text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => addItem(product, qty)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart size={17} aria-hidden />
                Add to Cart
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700"
              >
                <MessageCircle size={17} aria-hidden />
                Order Now via WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-white">
            Related Security Equipment
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
