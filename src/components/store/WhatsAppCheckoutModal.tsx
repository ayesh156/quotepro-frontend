import { useState, type FormEvent } from 'react';
import { MapPin, MessageCircle, Package, Wrench } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { InputField } from '../ui/InputField';
import { TextAreaField } from '../ui/TextAreaField';
import { SearchableSelect, type SearchableSelectOption } from '../ui/SearchableSelect';
import { Button } from '../ui/Button';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../hooks/useSettings';
import { formatLKR } from '../../utils/formatters';
import { buildWhatsAppLink, formatCartOrderMessage } from '../../utils/whatsapp';
import { BRAND } from '../../config/brand';
import { cn } from '../../lib/cn';

const CITY_OPTIONS: SearchableSelectOption[] = [
  { value: 'Mulatiyana', label: 'Mulatiyana', badge: 'Local' },
  { value: 'Matara', label: 'Matara' },
  { value: 'Hakmana', label: 'Hakmana' },
  { value: 'Kamburupitiya', label: 'Kamburupitiya' },
  { value: 'Akuressa', label: 'Akuressa' },
  { value: 'Dikwella', label: 'Dikwella' },
  { value: 'Weligama', label: 'Weligama' },
  { value: 'Galle', label: 'Galle' },
  { value: 'Hambantota', label: 'Hambantota' },
  { value: 'Tangalle', label: 'Tangalle' },
  { value: 'Colombo', label: 'Colombo' },
  { value: 'Gampaha', label: 'Gampaha' },
  { value: 'Kalutara', label: 'Kalutara' },
  { value: 'Kandy', label: 'Kandy' },
  { value: 'Kurunegala', label: 'Kurunegala' },
  { value: 'Ratnapura', label: 'Ratnapura' },
  { value: 'Other Area (Sri Lanka)', label: 'Other Area (Sri Lanka)' },
];

export function WhatsAppCheckoutModal() {
  const { items, totalAmount, isCheckoutOpen, closeCheckout, clearCart } = useCart();
  const { settings } = useSettings();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [city, setCity] = useState('Mulatiyana');
  const [address, setAddress] = useState('');
  const [servicePreference, setServicePreference] = useState<'equipment-only' | 'with-installation'>(
    'with-installation',
  );
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!customerName.trim()) nextErrors.customerName = 'Please enter your full name';
    if (!customerPhone.trim()) nextErrors.customerPhone = 'Please enter your mobile number';
    if (!address.trim()) nextErrors.address = 'Please enter your delivery or installation address';
    if (!city.trim()) nextErrors.city = 'Please select your city or area';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || items.length === 0) return;

    const message = formatCartOrderMessage({
      items,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      address: address.trim(),
      city: city.trim(),
      servicePreference,
      notes,
    });

    const ownerPhone = settings.company.whatsappNumber || settings.company.phone;
    const url = buildWhatsAppLink(ownerPhone, message);
    window.open(url, '_blank', 'noopener,noreferrer');
    clearCart();
    closeCheckout();
  };

  return (
    <Modal
      isOpen={isCheckoutOpen}
      onClose={closeCheckout}
      title="WhatsApp Order Checkout"
      description={`Review your order and send it directly to ${settings.company.name || BRAND.name} on WhatsApp.`}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>Order Summary ({items.length} {items.length === 1 ? 'product' : 'products'})</span>
            <span>Total: {formatLKR(totalAmount)}</span>
          </div>
          <ul className="max-h-32 space-y-1.5 overflow-y-auto text-sm">
            {items.map((item) => (
              <li key={item.productId} className="flex items-center justify-between gap-2">
                <span className="truncate text-slate-700 dark:text-zinc-200">
                  {item.quantity}× {item.name}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatLKR(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
            Service Preference
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setServicePreference('with-installation')}
              className={cn(
                'flex items-center gap-3 rounded-2xl border p-3.5 text-left transition',
                servicePreference === 'with-installation'
                  ? 'border-brand-600 bg-brand-50/80 ring-2 ring-brand-500/20 dark:border-brand-400 dark:bg-brand-500/15'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-white/5',
              )}
            >
              <Wrench
                size={18}
                className={
                  servicePreference === 'with-installation'
                    ? 'text-brand-600 dark:text-brand-400'
                    : 'text-slate-400'
                }
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Equipment + Installation
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Professional cabling &amp; app setup
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setServicePreference('equipment-only')}
              className={cn(
                'flex items-center gap-3 rounded-2xl border p-3.5 text-left transition',
                servicePreference === 'equipment-only'
                  ? 'border-brand-600 bg-brand-50/80 ring-2 ring-brand-500/20 dark:border-brand-400 dark:bg-brand-500/15'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-white/5',
              )}
            >
              <Package
                size={18}
                className={
                  servicePreference === 'equipment-only'
                    ? 'text-brand-600 dark:text-brand-400'
                    : 'text-slate-400'
                }
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Equipment Only
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Pickup or islandwide courier delivery
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label="Full Name"
            required
            placeholder="e.g. Kasun Perera"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            error={errors.customerName}
          />
          <InputField
            label="Mobile Number"
            required
            placeholder="e.g. 077 123 4567"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            error={errors.customerPhone}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SearchableSelect
            label="City / Area"
            required
            value={city}
            onChange={setCity}
            options={CITY_OPTIONS}
            icon={<MapPin size={16} />}
            searchPlaceholder="Search Sri Lankan city…"
            error={errors.city}
          />
          <InputField
            label="Delivery / Installation Address"
            required
            placeholder="Street / Town / Landmark"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            error={errors.address}
          />
        </div>

        <TextAreaField
          label="Optional Notes"
          rows={2}
          placeholder="Preferred date, number of floors, or any special requirements…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={closeCheckout}>
            Cancel
          </Button>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700"
          >
            <MessageCircle size={17} aria-hidden />
            Send Order via WhatsApp
          </button>
        </div>
      </form>
    </Modal>
  );
}
