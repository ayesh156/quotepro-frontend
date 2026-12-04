import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  HardDrive,
  Headphones,
  MessageCircle,
  Package,
  Radio,
  ShieldCheck,
  Sun,
  Video,
  Wrench,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { Product } from '../../types/product';
import { ProductCard } from '../../components/store/ProductCard';
import { useSettings } from '../../hooks/useSettings';
import { buildWhatsAppLink } from '../../utils/whatsapp';
import { BRAND } from '../../config/brand';

const CATEGORIES = [
  {
    name: 'Indoor Wi-Fi Cameras',
    desc: 'Smart pan/tilt & two-way audio for homes & shops',
    icon: Camera,
  },
  {
    name: 'Outdoor Bullet Cameras',
    desc: 'IP67 weatherproof with vivid Color Night Vision',
    icon: Video,
  },
  {
    name: '360° PTZ Cameras',
    desc: 'Motorized auto-tracking with active siren defense',
    icon: Radio,
  },
  {
    name: 'Solar 4G Cameras',
    desc: 'Wire-free SIM + solar power for remote sites',
    icon: Sun,
  },
  {
    name: 'Complete CCTV Kits',
    desc: '4CH & 8CH DVR/NVR bundles ready to install',
    icon: Package,
  },
  {
    name: 'Storage & Accessories',
    desc: 'Surveillance HDDs, cables & power supplies',
    icon: HardDrive,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Free Site Assessment',
    desc: 'We evaluate blind spots, lighting, and cabling routes for your home or business.',
    icon: Cpu,
  },
  {
    step: '02',
    title: 'Clean Professional Install',
    desc: 'Neat conduit cabling, weatherproof mounting, and tidy DVR/NVR rack setup.',
    icon: Wrench,
  },
  {
    step: '03',
    title: 'Mobile & PC App Setup',
    desc: 'Live view, playback, and motion alerts configured on your smartphones.',
    icon: CheckCircle2,
  },
  {
    step: '04',
    title: 'Warranty & 24/7 Support',
    desc: 'Manufacturer warranty backed by responsive local technical assistance.',
    icon: Headphones,
  },
];

export default function HomePage() {
  const { settings } = useSettings();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const companyName = settings.company.name || BRAND.name;
  const ownerPhone = settings.company.whatsappNumber || settings.company.phone;
  const quickQuoteUrl = buildWhatsAppLink(
    ownerPhone,
    `Hello ${companyName}! I would like an instant CCTV quotation / consultation.`,
  );

  useEffect(() => {
    let active = true;
    apiFetch<Product[]>('/store/products?featured=true')
      .then((data) => {
        if (active) setFeatured(data.slice(0, 6));
      })
      .catch(() => {
        if (active) setFeatured([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#0F294A]/90 py-16 text-white sm:py-24">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: `url('${BRAND.bgImageUrl}')` }}
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#0F294A]/95 via-[#1E3A8A]/85 to-[#C81E1E]/35"
          aria-hidden
        />

        <div className="relative mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-100 backdrop-blur-md">
              <ShieldCheck size={15} className="text-accent-400" aria-hidden />
              {companyName}
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Smart Surveillance.{' '}
              <span className="bg-gradient-to-r from-white via-brand-200 to-accent-300 bg-clip-text text-transparent">
                Total Peace of Mind.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Shop genuine Hikvision, EZVIZ, and 4G Solar CCTV cameras, complete DVR/NVR security kits, and surveillance storage — with islandwide delivery and expert installation across Sri Lanka.
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-accent-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-accent-600/30 transition hover:bg-accent-700"
              >
                Explore Cameras
                <ArrowRight size={17} aria-hidden />
              </Link>
              <a
                href={quickQuoteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <MessageCircle size={17} className="text-emerald-400" aria-hidden />
                Instant WhatsApp Quote
              </a>
            </div>
          </div>

          {/* Trust Stats */}
          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {[
              { label: 'HD / 4K Surveillance', sub: 'Crystal-clear ColorVu & 2K+' },
              { label: 'Warranty Backed', sub: '1–2 Years Official Coverage' },
              { label: 'Professional Install', sub: 'Homes, Shops & Warehouses' },
              { label: '24/7 Support', sub: 'Direct Owner Assistance' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md"
              >
                <p className="text-sm font-bold text-white">{stat.label}</p>
                <p className="mt-0.5 text-xs text-slate-200/80">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Category Showcase */}
      <section className="mx-auto mt-14 max-w-7xl px-2.5 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
              Browse by Category
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Security Solutions for Every Space
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-white"
          >
            View full catalog <ArrowRight size={15} aria-hidden />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/products?category=${encodeURIComponent(cat.name)}`}
                className="glass group flex items-start gap-4 rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600/10 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white dark:bg-brand-500/20 dark:text-brand-300">
                  <Icon size={22} aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                    {cat.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured CCTV Products */}
      <section className="mx-auto mt-16 max-w-7xl px-2.5 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
              Top Picks
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Featured CCTV Cameras &amp; Kits
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
          >
            Shop All Products <ArrowRight size={15} aria-hidden />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass h-96 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="glass rounded-3xl p-10 text-center">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              Catalog products are being updated.
            </p>
            <Link
              to="/products"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Browse All Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Why Choose LC Security / Installation Workflow */}
      <section className="mx-auto mt-16 max-w-7xl px-2.5 sm:px-6 lg:px-8">
        <div className="glass-strong rounded-3xl p-6 sm:p-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
              End-to-End Service
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Why Choose {companyName}?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
              From choosing the right camera resolution to neat installation and mobile app configuration, we handle everything.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200/80 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                      <Icon size={18} aria-hidden />
                    </span>
                    <span className="text-2xl font-black text-slate-200 dark:text-white/15">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#0F294A] to-brand-700 p-6 text-white sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold">Need a custom CCTV package for your property?</h3>
              <p className="mt-1 text-sm text-brand-100">
                Chat with us on WhatsApp or visit our Seenipella, Mulatiyana location.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={quickQuoteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700"
              >
                <MessageCircle size={16} aria-hidden />
                WhatsApp Us
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
              >
                Contact &amp; Map
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
