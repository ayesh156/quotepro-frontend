import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Cpu,
  HardDrive,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
  Sun,
  Wrench,
} from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';
import { BRAND } from '../../config/constants';
import { buildWhatsAppLink } from '../../utils/whatsapp';

const SERVICES = [
  {
    title: 'Residential & Commercial CCTV',
    desc: 'Custom-engineered indoor and outdoor surveillance layouts for homes, retail shops, offices, warehouses, and estates.',
    icon: Camera,
    accent: 'bg-brand-600/10 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300',
  },
  {
    title: 'Hikvision & EZVIZ Authorized Products',
    desc: '100% genuine ColorVu, AcuSense, smart Wi-Fi, and 360° PTZ cameras sourced directly with official serial verification.',
    icon: ShieldCheck,
    accent: 'bg-accent-600/10 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300',
  },
  {
    title: '4G Solar Off-Grid Monitoring',
    desc: 'Wire-free solar-powered 4G LTE cameras built for farms, construction sites, and remote properties without grid power or Wi-Fi.',
    icon: Sun,
    accent: 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  {
    title: 'NVR / DVR & Storage Systems',
    desc: 'High-capacity 4CH, 8CH, 16CH, and 32CH recorders paired with dedicated surveillance-grade hard drives for 24/7 recording.',
    icon: HardDrive,
    accent: 'bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  },
  {
    title: 'Maintenance & Technical Support',
    desc: 'System health checks, firmware updates, hard drive upgrades, cabling repairs, and remote troubleshooting across Sri Lanka.',
    icon: Wrench,
    accent: 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  {
    title: 'Smart Mobile & PC Viewing',
    desc: 'Complete Hik-Connect and EZVIZ cloud setup with instant motion alerts, playback, and multi-device access for your family or team.',
    icon: Smartphone,
    accent: 'bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
];

const HIGHLIGHTS = [
  {
    title: 'Genuine Hardware',
    desc: 'Authentic, factory-sealed security hardware with zero counterfeit or refurbished components.',
    icon: Award,
  },
  {
    title: 'Manufacturer Warranty',
    desc: 'Official 1 to 2-year hardware warranty backed by fast local replacement & service support.',
    icon: CheckCircle2,
  },
  {
    title: 'Clean Cabling & App Setup',
    desc: 'Weatherproof conduit routing, tidy power distribution, and full smartphone configuration.',
    icon: Cpu,
  },
  {
    title: 'Islandwide Support',
    desc: 'Based in Seenipella, Mulatiyana with responsive consultation, delivery, and installation support.',
    icon: Headphones,
  },
];

export default function AboutPage() {
  const { settings } = useSettings();
  const company = settings.company;

  const companyName = company.name || BRAND.name;
  const companyLogo = company.logo || BRAND.logo;
  const companyAddress = company.address || BRAND.address;
  const primaryPhone = company.phone || BRAND.phone;
  const secondaryPhone = company.secondaryPhone || BRAND.secondaryPhone;
  const whatsappNumber = company.whatsappNumber || primaryPhone;
  const companyEmail = company.email || BRAND.email;
  const businessHours = company.businessHours || BRAND.businessHours || 'Always open';

  const whatsappUrl = buildWhatsAppLink(
    whatsappNumber,
    `Hello ${companyName}! I visited your About Us page and would like to discuss a CCTV / security solution.`,
  );

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-2.5 py-8 sm:space-y-14 sm:px-6 sm:py-12 lg:px-8">
      {/* Hero / Mission Section */}
      <section className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#0F294A] via-[#132f57] to-[#1E3A8A] p-5 text-white shadow-2xl sm:p-10 lg:p-12">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent-600/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-brand-400/20 blur-3xl" aria-hidden />

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-accent-300">
              <ShieldCheck size={14} aria-hidden /> About {companyName}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Protecting Homes &amp; Businesses Across Sri Lanka with Precision Surveillance
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
              <strong className="font-semibold text-white">{companyName}</strong> is a dedicated CCTV and smart security engineering specialist based in{' '}
              <span className="text-white">{companyAddress}</span>. We combine genuine Hikvision &amp; EZVIZ hardware, clean architectural installation, and reliable after-sales support to deliver peace of mind 24/7.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-accent-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-accent-950/30 transition hover:bg-accent-500"
              >
                Explore Products <ArrowRight size={16} aria-hidden />
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
              >
                <MessageCircle size={16} aria-hidden />
                WhatsApp Consultation
              </a>
            </div>
          </div>

          {/* Company Snapshot Card */}
          <div className="rounded-2xl border border-white/15 bg-slate-950/35 p-5 backdrop-blur-xl lg:col-span-4">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <img
                src={companyLogo}
                alt={companyName}
                className="h-12 w-12 shrink-0 rounded-xl bg-white object-contain p-1 shadow"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold tracking-wide text-white">{companyName}</p>
                <p className="text-xs font-medium text-accent-300">Authorized Security Solutions</p>
              </div>
            </div>
            <dl className="mt-4 space-y-3 text-xs sm:text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-accent-400" aria-hidden />
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">Location</dt>
                  <dd className="font-medium text-slate-100">{companyAddress}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone size={16} className="mt-0.5 shrink-0 text-accent-400" aria-hidden />
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">VIP &amp; Support Hotlines</dt>
                  <dd className="space-y-0.5 font-medium text-slate-100">
                    <a href={`tel:${primaryPhone.replace(/\s+/g, '')}`} className="block hover:text-accent-300">
                      {primaryPhone}
                    </a>
                    {secondaryPhone && (
                      <a href={`tel:${secondaryPhone.replace(/\s+/g, '')}`} className="block text-slate-300 hover:text-accent-300">
                        {secondaryPhone}
                      </a>
                    )}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail size={16} className="mt-0.5 shrink-0 text-accent-400" aria-hidden />
                <div className="min-w-0">
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">Email</dt>
                  <dd className="truncate font-medium text-slate-100">
                    <a href={`mailto:${companyEmail}`} className="hover:text-accent-300">
                      {companyEmail}
                    </a>
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock size={16} className="mt-0.5 shrink-0 text-accent-400" aria-hidden />
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">Business Hours</dt>
                  <dd className="font-medium text-emerald-300">{businessHours}</dd>
                </div>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Core Security Services & Expertise */}
      <section className="space-y-5">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-accent-400">
            What We Do
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Core Security Services &amp; Expertise
          </h2>
          <p className="mt-2 text-sm text-slate-200">
            End-to-end surveillance design, genuine hardware supply, and neat professional installation tailored to your site.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.title}
                className="glass-strong flex flex-col rounded-3xl p-4 transition hover:-translate-y-0.5 hover:shadow-xl sm:p-6"
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${service.accent}`}>
                  <Icon size={21} aria-hidden />
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  {service.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                  {service.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trust & Quality Highlights */}
      <section className="glass-strong rounded-3xl p-4 sm:p-8">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-accent-600 dark:text-accent-400">
              Why Choose {companyName}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Built on Trust, Quality &amp; Local Accountability
            </h2>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 size={14} aria-hidden /> Official Warranty &amp; Support
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F294A] text-white dark:bg-brand-600">
                  <Icon size={18} aria-hidden />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Direct CTA Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          to="/products"
          className="glass-strong group flex flex-col justify-between rounded-3xl p-5 transition hover:border-brand-400 hover:shadow-xl sm:p-6"
        >
          <div>
            <span className="inline-flex rounded-xl bg-brand-600/10 p-2.5 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
              <Camera size={20} aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Browse CCTV Catalog
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
              Compare cameras, 4G solar units, and complete 4CH/8CH kits with transparent LKR pricing.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 transition group-hover:translate-x-1 dark:text-brand-400">
            Shop Products <ArrowRight size={16} aria-hidden />
          </span>
        </Link>

        <Link
          to="/contact"
          className="glass-strong group flex flex-col justify-between rounded-3xl p-5 transition hover:border-accent-400 hover:shadow-xl sm:p-6"
        >
          <div>
            <span className="inline-flex rounded-xl bg-accent-600/10 p-2.5 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300">
              <MapPin size={20} aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Visit or Send Inquiry
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
              View our Seenipella, Mulatiyana location map, hotlines, and custom quotation request form.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-accent-700 transition group-hover:translate-x-1 dark:text-accent-400">
            Contact Us <ArrowRight size={16} aria-hidden />
          </span>
        </Link>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col justify-between rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-700 p-5 text-white shadow-xl transition hover:from-emerald-500 hover:to-emerald-600 sm:p-6"
        >
          <div>
            <span className="inline-flex rounded-xl bg-white/15 p-2.5 text-white">
              <MessageCircle size={20} aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-bold text-white">
              Instant WhatsApp Consultation
            </h3>
            <p className="mt-1.5 text-sm text-emerald-50">
              Chat directly with our security engineers for a free site quote or product recommendation.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-white transition group-hover:translate-x-1">
            Chat on WhatsApp <ArrowRight size={16} aria-hidden />
          </span>
        </a>
      </section>
    </div>
  );
}
