import { Link } from 'react-router-dom';
import { MessageCircle, ShieldCheck, ShoppingCart, Sparkles } from 'lucide-react';
import type { Product } from '../../types/product';
import { formatLKR } from '../../utils/formatters';
import { buildWhatsAppLink, formatSingleProductWhatsAppMessage } from '../../utils/whatsapp';
import { BRAND } from '../../config/brand';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../hooks/useSettings';
import { cn } from '../../lib/cn';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { settings } = useSettings();
  const ownerPhone = settings.company.whatsappNumber || settings.company.phone;

  const specTags = product.specifications
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((line) => {
      const idx = line.indexOf(':');
      return idx > -1 ? line.slice(idx + 1).trim() : line;
    });

  const discountPct =
    product.comparePrice && product.comparePrice > product.price
      ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
      : 0;

  const whatsappUrl = buildWhatsAppLink(
    ownerPhone,
    formatSingleProductWhatsAppMessage({
      name: product.name,
      sku: product.sku,
      price: product.price,
      warranty: product.warranty,
      quantity: 1,
    }),
  );

  return (
    <article className="glass group flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
      <Link
        to={`/products/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100/90 dark:bg-slate-900/80"
      >
        <img
          src={product.imageUrl || BRAND.logoUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
        />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-lg bg-[#0F294A]/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white shadow-sm backdrop-blur-sm">
            {product.brand}
          </span>
          {product.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-accent-600/95 px-2 py-1 text-[11px] font-semibold text-white shadow-sm">
              <Sparkles size={11} aria-hidden /> Featured
            </span>
          )}
        </div>

        {discountPct > 0 && (
          <span className="absolute right-3 top-3 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white shadow-sm">
            -{discountPct}%
          </span>
        )}

        <span
          className={cn(
            'absolute bottom-3 right-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md',
            product.inStock
              ? 'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-700 ring-1 ring-rose-500/30 dark:bg-rose-500/20 dark:text-rose-300',
          )}
        >
          {product.inStock ? 'In Stock' : 'Out of Stock'}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
          <span className="truncate font-medium text-brand-700 dark:text-brand-300">
            {product.category}
          </span>
          {product.sku && <span className="shrink-0 font-mono text-[11px]">{product.sku}</span>}
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="line-clamp-2 text-base font-bold leading-snug text-slate-900 transition hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
        >
          {product.name}
        </Link>

        {specTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {specTags.map((tag, i) => (
              <span
                key={i}
                className="max-w-full truncate rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/10 dark:text-zinc-300"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
          <ShieldCheck size={14} className="shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
          <span className="truncate">{product.warranty}</span>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
              {formatLKR(product.price)}
            </span>
            {product.comparePrice && product.comparePrice > product.price && (
              <span className="text-xs text-slate-400 line-through tabular-nums dark:text-zinc-500">
                {formatLKR(product.comparePrice)}
              </span>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!product.inStock}
              onClick={() => addItem(product, 1)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart size={14} aria-hidden />
              Add to Cart
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white"
            >
              <MessageCircle size={14} aria-hidden />
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
