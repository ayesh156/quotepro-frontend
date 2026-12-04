import { useState, type FormEvent } from 'react';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Send,
} from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';
import { BRAND } from '../../config/constants';
import { InputField } from '../../components/ui/InputField';
import { TextAreaField } from '../../components/ui/TextAreaField';
import { SearchableSelect, type SearchableSelectOption } from '../../components/ui/SearchableSelect';
import { buildWhatsAppLink } from '../../utils/whatsapp';

const INQUIRY_TYPES: SearchableSelectOption[] = [
  { value: 'CCTV Installation Quote', label: 'CCTV Installation Quote', badge: 'Popular' },
  { value: 'Product Inquiry', label: 'Product Inquiry' },
  { value: 'Repair & Maintenance', label: 'Repair & Maintenance' },
  { value: 'Technical Support', label: 'Technical Support' },
];

export default function ContactPage() {
  const { settings } = useSettings();
  const company = settings.company;

  const companyName = company.name || BRAND.name;
  const companyAddress = company.address || BRAND.address;
  const primaryPhone = company.phone || BRAND.phone;
  const secondaryPhone = company.secondaryPhone || BRAND.secondaryPhone;
  const whatsappNumber = company.whatsappNumber || primaryPhone;
  const companyEmail = company.email || BRAND.email;
  const businessHours = company.businessHours || BRAND.businessHours || 'Always open';

  const mapEmbedUrl =
    company.googleMapsEmbedUrl?.trim() ||
    `https://maps.google.com/maps?q=${encodeURIComponent(companyAddress)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    companyAddress,
  )}`;

  const [inquiryType, setInquiryType] = useState('CCTV Installation Quote');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInquirySubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Enter your name';
    if (!phone.trim()) nextErrors.phone = 'Enter your phone number';
    if (!message.trim()) nextErrors.message = 'Enter your message or requirements';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const text = [
      `*Website Inquiry — ${companyName}*`,
      '',
      `📌 *Inquiry Type:* ${inquiryType}`,
      `👤 *Name:* ${name.trim()}`,
      `📞 *Phone:* ${phone.trim()}`,
      ...(location.trim() ? [`📍 *Location:* ${location.trim()}`] : []),
      '',
      `💬 *Message:*\n${message.trim()}`,
    ].join('\n');

    window.open(buildWhatsAppLink(whatsappNumber, text), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mx-auto max-w-7xl px-2.5 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-accent-400">
          Get In Touch
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Contact {companyName}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Visit our showroom, call our VIP hotline, or send a direct WhatsApp inquiry for fast CCTV quotes and support.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Business Info + Interactive Map */}
        <div className="space-y-6 lg:col-span-6">
          <div className="glass-strong rounded-3xl p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Business Contact Details
            </h2>
            <div className="mt-5 space-y-4 text-sm">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600/10 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                  <MapPin size={18} aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Address
                  </p>
                  <p className="mt-0.5 font-medium text-slate-900 dark:text-white">
                    {companyAddress}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <Phone size={18} aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Phone &amp; WhatsApp
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <a
                      href={`tel:${primaryPhone.replace(/\s+/g, '')}`}
                      className="font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                    >
                      {primaryPhone} <span className="text-xs font-normal text-emerald-600">(VIP / WhatsApp)</span>
                    </a>
                    {secondaryPhone && (
                      <a
                        href={`tel:${secondaryPhone.replace(/\s+/g, '')}`}
                        className="font-semibold text-slate-700 hover:text-brand-600 dark:text-zinc-300"
                      >
                        {secondaryPhone}
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600/10 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                  <Mail size={18} aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Email
                  </p>
                  <a
                    href={`mailto:${companyEmail}`}
                    className="mt-0.5 block font-medium text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                  >
                    {companyEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-600/10 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300">
                  <Clock size={18} aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Business Hours
                  </p>
                  <p className="mt-0.5 font-medium text-slate-900 dark:text-white">
                    {businessHours}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Embedded Google Map */}
          <div className="glass-strong overflow-hidden rounded-3xl p-4">
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <Navigation size={16} className="text-brand-600 dark:text-brand-400" aria-hidden />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Our Location Map
                </h2>
              </div>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                Open in Google Maps
                <ExternalLink size={12} aria-hidden />
              </a>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10">
              <iframe
                title={`${companyName} Location Map`}
                src={mapEmbedUrl}
                className="h-72 w-full border-0 sm:h-80"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>

        {/* Right: Direct WhatsApp Inquiry Form */}
        <div className="lg:col-span-6">
          <div className="glass-strong rounded-3xl p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
                <MessageCircle size={20} aria-hidden />
              </span>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Direct WhatsApp Inquiry
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Send your inquiry directly to our WhatsApp for a fast response.
                </p>
              </div>
            </div>

            <form onSubmit={handleInquirySubmit} className="mt-6 space-y-4">
              <SearchableSelect
                label="Inquiry Type"
                required
                value={inquiryType}
                onChange={setInquiryType}
                options={INQUIRY_TYPES}
                searchPlaceholder="Select inquiry type…"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  label="Your Name"
                  required
                  placeholder="e.g. Nimal Perera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={errors.name}
                />
                <InputField
                  label="Phone / WhatsApp Number"
                  required
                  placeholder="e.g. 071 234 5678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={errors.phone}
                />
              </div>

              <InputField
                label="Your City / Location"
                placeholder="e.g. Mulatiyana, Matara"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />

              <TextAreaField
                label="Message / Requirements"
                required
                rows={4}
                placeholder="Tell us how many cameras you need, property type (home/shop/office), or any questions…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                error={errors.message}
              />

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700"
              >
                <Send size={16} aria-hidden />
                Send Inquiry on WhatsApp
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
