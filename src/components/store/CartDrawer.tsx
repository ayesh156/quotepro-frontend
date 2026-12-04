import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatLKR } from '../../utils/formatters';
import { BRAND } from '../../config/brand';

export function CartDrawer() {
  const {
    items,
    totalItems,
    totalAmount,
    isDrawerOpen,
    closeDrawer,
    openCheckout,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={closeDrawer}
        aria-hidden
      />

      <aside className="glass-strong relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200/70 shadow-2xl dark:border-white/10">
        <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <ShoppingBag size={18} aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Your Security Cart</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {totalItems} {totalItems === 1 ? 'item' : 'items'} selected
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="custom-scrollbar flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-zinc-500">
                <ShoppingBag size={28} />
              </div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">Your cart is empty</p>
              <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-zinc-400">
                Browse our CCTV cameras, complete kits, and accessories to build your WhatsApp order.
              </p>
              <Link
                to="/products"
                onClick={closeDrawer}
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                Explore Cameras
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="flex gap-3.5 rounded-2xl border border-slate-200/80 bg-white/70 p-3.5 dark:border-white/10 dark:bg-white/5"
                >
                  <img
                    src={item.imageUrl || BRAND.logoUrl}
                    alt={item.name}
                    className="h-20 w-20 shrink-0 rounded-xl bg-white object-contain p-1.5 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.slug}`}
                        onClick={closeDrawer}
                        className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                      {formatLKR(item.price)} each
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white dark:border-zinc-700 dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="min-w-[2rem] text-center text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatLKR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-200/70 bg-white/80 p-5 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/70">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600 dark:text-zinc-400">Grand Total</span>
              <span className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
                {formatLKR(totalAmount)}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={openCheckout}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700"
              >
                <MessageCircle size={18} aria-hidden />
                Checkout via WhatsApp
              </button>
              <button
                type="button"
                onClick={clearCart}
                className="w-full rounded-xl py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-200"
              >
                Clear Cart
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
