import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Calculator, FileText, MapPin, Package, Plus, Receipt, Save, Trash2, UserPlus, Users,
} from 'lucide-react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/InputField';
import { SelectField } from '../../components/ui/SelectField';
import { DatePicker } from '../../components/ui/DatePicker';
import { TextAreaField } from '../../components/ui/TextAreaField';
import { EmptyState } from '../../components/ui/EmptyState';
import { buttonVariants } from '../../components/ui/button-variants';
import { ClientFormModal } from '../../features/customers/ClientFormModal';
import { ItemImagePicker } from '../../features/quotations/ItemImage';
import { useAppData } from '../../hooks/useAppData';
import { useSettings } from '../../hooks/useSettings';
import { useQuotationCalculations } from '../../hooks/useQuotationCalculations';
import { amountToWords, formatCurrency, toNumber } from '../../utils/formatters';
import { addDays, todayISO } from '../../utils/date';
import { createId } from '../../lib/id';
import { lineTotal } from '../../utils/calculations';
import { cn } from '../../lib/cn';
import type { ClientInput, DiscountType, Quotation, TaxConfig } from '../../types/quotation';
import type { Invoice } from '../../types/invoice';

interface ItemRow {
  id: string;
  description: string;
  warranty: string;
  quantity: string;
  unitPrice: string;
  imageUrl: string;
}

interface FormState {
  quotationId: string;
  clientId: string;
  installationSite: string;
  issueDate: string;
  dueDate: string;
  items: ItemRow[];
  discountType: DiscountType;
  discountValue: string;
  tax: TaxConfig;
  notes: string;
  paymentDetails: string;
  paymentMethod: string;
  status: 'unpaid' | 'paid' | 'cancelled';
}

interface FormErrors {
  clientId?: string;
  issueDate?: string;
  dueDate?: string;
  items?: string;
  rows?: Record<string, { description?: string; quantity?: string; unitPrice?: string }>;
  discount?: string;
}

const newRow = (defaultWarranty = '1 Year'): ItemRow => ({
  id: createId(),
  description: '',
  warranty: defaultWarranty,
  quantity: '1',
  unitPrice: '',
  imageUrl: '',
});

function fromInvoice(inv: Invoice, defaultNotes: string, defaultPayment: string): FormState {
  return {
    quotationId: inv.quotationId ?? '',
    clientId: inv.clientId ?? '',
    installationSite: inv.installationSite ?? '',
    issueDate: inv.issueDate,
    dueDate: inv.dueDate,
    items:
      inv.items && inv.items.length > 0
        ? inv.items.map((i) => ({
            id: i.id,
            description: i.description,
            warranty: i.warranty ?? '1 Year',
            quantity: String(i.quantity),
            unitPrice: String(i.unitPrice),
            imageUrl: i.imageUrl ?? '',
          }))
        : [
            {
              id: createId(),
              description: inv.quotationNumber
                ? `Services & Equipment per Quotation ${inv.quotationNumber}`
                : `Invoice ${inv.invoiceNumber}`,
              warranty: '1 Year',
              quantity: '1',
              unitPrice: String(inv.amount),
              imageUrl: '',
            },
          ],
    discountType: inv.discountType ?? 'percentage',
    discountValue: inv.discountValue ? String(inv.discountValue) : '',
    tax: inv.tax ?? { vatEnabled: false, vatRate: 18, ssclEnabled: false, ssclRate: 2.5 },
    notes: inv.notes ?? defaultNotes,
    paymentDetails: inv.paymentDetails ?? defaultPayment,
    paymentMethod: inv.paymentMethod ?? '',
    status: inv.status === 'overdue' ? 'unpaid' : inv.status,
  };
}

function fromQuotationTemplate(q: Quotation, defaultPayment: string): FormState {
  const today = todayISO();
  return {
    quotationId: q.id,
    clientId: q.clientId,
    installationSite: q.installationSite ?? '',
    issueDate: today,
    dueDate: addDays(today, 14),
    items: q.items.map((i) => ({
      id: createId(),
      description: i.description,
      warranty: i.warranty ?? '1 Year',
      quantity: String(i.quantity),
      unitPrice: String(i.unitPrice),
      imageUrl: i.imageUrl ?? '',
    })),
    discountType: q.discountType,
    discountValue: q.discountValue ? String(q.discountValue) : '',
    tax: { ...q.tax },
    notes: q.notes,
    paymentDetails: defaultPayment,
    paymentMethod: '',
    status: 'unpaid',
  };
}

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};
  const subtotal = form.items.reduce((sum, item) => sum + lineTotal(item), 0);
  if (!form.clientId) errors.clientId = 'Select a client or add a new one';
  if (!form.issueDate) errors.issueDate = 'Issue date is required';
  if (!form.dueDate) errors.dueDate = 'Due date is required';

  const rows: NonNullable<FormErrors['rows']> = {};
  form.items.forEach((item) => {
    const e: { description?: string; quantity?: string; unitPrice?: string } = {};
    if (!item.description.trim()) e.description = 'Description is required';
    if (!(toNumber(item.quantity) > 0)) e.quantity = 'Must be more than 0';
    if (toNumber(item.unitPrice) < 0 || item.unitPrice.trim() === '') e.unitPrice = 'Enter a price';
    if (Object.keys(e).length) rows[item.id] = e;
  });
  if (Object.keys(rows).length) errors.rows = rows;
  if (form.items.length === 0) errors.items = 'Add at least one item';

  const discount = toNumber(form.discountValue);
  if (discount < 0) errors.discount = 'Discount cannot be negative';
  else if (form.discountType === 'percentage' && discount > 100) errors.discount = 'Maximum is 100%';
  else if (form.discountType === 'fixed' && discount > subtotal) errors.discount = 'Discount is more than the subtotal';
  return errors;
}

export default function CreateInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { clients, quotations, invoices, addClient, createInvoice, updateInvoice } = useAppData();
  const { settings } = useSettings();

  const existing = id ? invoices.find((i) => i.id === id) : undefined;
  const isEdit = !!id;
  const initialQuoteId = searchParams.get('quotationId') ?? '';
  const initialQuote = initialQuoteId ? quotations.find((q) => q.id === initialQuoteId) : undefined;
  const defaultWarranty = settings.quotation.defaultWarranty || '1 Year Comprehensive Warranty';
  const defaultPayment = settings.quotation.paymentDetails || '';

  const [form, setForm] = useState<FormState>(() => {
    if (existing) return fromInvoice(existing, settings.quotation.notes, defaultPayment);
    if (initialQuote) return fromQuotationTemplate(initialQuote, defaultPayment);
    const today = todayISO();
    return {
      quotationId: '',
      clientId: '',
      installationSite: '',
      issueDate: today,
      dueDate: addDays(today, 14),
      items: [newRow(defaultWarranty)],
      discountType: 'percentage',
      discountValue: '',
      tax: { ...settings.tax },
      notes: settings.quotation.notes,
      paymentDetails: defaultPayment,
      paymentMethod: '',
      status: 'unpaid',
    };
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [clientModalOpen, setClientModalOpen] = useState(false);

  const selectedClient = clients.find((c) => c.id === form.clientId);

  const totals = useQuotationCalculations(
    form.items,
    form.discountValue,
    form.tax,
    form.discountType,
  );

  const clientOptions = useMemo(
    () =>
      clients.map((c) => ({
        value: c.id,
        label: c.companyName,
        description: [c.contactName, c.city].filter(Boolean).join(' · '),
      })),
    [clients],
  );

  const quoteOptions = useMemo(
    () => [
      { value: '', label: 'None (Standalone Invoice)' },
      ...quotations
        .filter((q) => q.status !== 'rejected')
        .map((q) => ({
          value: q.id,
          label: `${q.quoteNumber} — ${q.client.companyName}`,
          description: `${formatCurrency(q.totals.grandTotal)} · ${q.items.length} item(s)`,
        })),
    ],
    [quotations],
  );

  const update = (patch: Partial<FormState>) => {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      if (submitted) setErrors(validate(next));
      return next;
    });
  };

  const handleImportQuotation = (qId: string) => {
    if (!qId) {
      update({ quotationId: '' });
      return;
    }
    const q = quotations.find((item) => item.id === qId);
    if (!q) return;
    setForm(fromQuotationTemplate(q, defaultPayment));
  };

  const updateRow = (rowId: string, patch: Partial<ItemRow>) => {
    update({ items: form.items.map((r) => (r.id === rowId ? { ...r, ...patch } : r)) });
  };

  const addRow = () => update({ items: [...form.items, newRow(defaultWarranty)] });
  const removeRow = (rowId: string) => {
    if (form.items.length === 1) return;
    update({ items: form.items.filter((r) => r.id !== rowId) });
  };

  const handleAddClient = async (input: ClientInput) => {
    const client = await addClient(input);
    update({ clientId: client.id });
    setClientModalOpen(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setSaveError('');
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0 || !selectedClient) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        quotationId: form.quotationId || null,
        clientId: selectedClient.id,
        installationSite: form.installationSite.trim(),
        issueDate: form.issueDate,
        dueDate: form.dueDate,
        items: form.items.map((item) => ({
          id: item.id,
          description: item.description.trim(),
          warranty: item.warranty.trim() || '1 Year',
          quantity: toNumber(item.quantity),
          unitPrice: toNumber(item.unitPrice),
          ...(item.imageUrl.trim() ? { imageUrl: item.imageUrl.trim() } : {}),
        })),
        discountType: form.discountType,
        discountValue: toNumber(form.discountValue),
        tax: form.tax,
        notes: form.notes.trim(),
        paymentDetails: form.paymentDetails.trim(),
        paymentMethod: form.paymentMethod.trim(),
        status: form.status,
      };

      const saved = isEdit && existing ? await updateInvoice(existing.id, payload) : await createInvoice(payload);
      if (saved) navigate(`/system/invoices/${saved.id}`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && !existing) {
    return (
      <Card>
        <EmptyState
          icon={<Receipt size={28} />}
          title="Invoice not found"
          description="It may have been deleted."
          action={<Link to="/system/invoices" className={buttonVariants({ variant: 'outline' })}>Back to invoices</Link>}
        />
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link to="/system/invoices" className="rounded-xl p-2 text-slate-500 hover:bg-white/80 dark:text-zinc-400 dark:hover:bg-zinc-800" aria-label="Back to invoices">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isEdit ? `Edit ${existing?.invoiceNumber}` : 'New Invoice'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-zinc-400">
              Create a standalone invoice or import items from an existing quotation.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/system/invoices" className={buttonVariants({ variant: 'outline', className: 'flex-1 sm:flex-none' })}>Cancel</Link>
          <Button type="submit" loading={saving} leftIcon={<Save size={16} />} className="flex-1 sm:flex-none">
            {saving ? 'Saving…' : isEdit ? 'Update Invoice' : 'Save Invoice'}
          </Button>
        </div>
      </div>

      {saveError && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {saveError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Import from Quotation (optional) */}
          {!isEdit && (
            <Card>
              <CardHeader
                title="Import from Quotation (Optional)"
                description="Copy client, line items, images, warranty, and taxes from a quotation, or leave as Standalone."
              />
              <SelectField
                aria-label="Import from quotation"
                icon={<FileText size={16} />}
                searchable
                value={form.quotationId}
                onChange={handleImportQuotation}
                options={quoteOptions}
              />
            </Card>
          )}

          {/* Client & Dates */}
          <Card className="overflow-hidden">
            <CardHeader title="Client & Dates" description="Select the customer and billing dates." />
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 sm:col-span-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <SelectField
                    label="Client"
                    required
                    searchable
                    icon={<Users size={16} />}
                    placeholder="Choose a client…"
                    value={form.clientId}
                    onChange={(v) => update({ clientId: v })}
                    options={clientOptions}
                    error={errors.clientId}
                    containerClassName="min-w-0 flex-1"
                  />
                  <Button type="button" variant="outline" onClick={() => setClientModalOpen(true)} leftIcon={<UserPlus size={16} />} className="w-full shrink-0 sm:w-auto">
                    New Client
                  </Button>
                </div>
              </div>

              <InputField
                label="Installation Site / Project Location"
                icon={<MapPin size={16} />}
                placeholder="Leave blank to use client billing address"
                value={form.installationSite}
                onChange={(e) => update({ installationSite: e.target.value })}
                containerClassName="sm:col-span-2"
              />

              <DatePicker
                label="Issue Date"
                required
                value={form.issueDate}
                onChange={(v) => update({ issueDate: v })}
                error={errors.issueDate}
              />

              <DatePicker
                label="Due Date"
                required
                value={form.dueDate}
                onChange={(v) => update({ dueDate: v })}
                error={errors.dueDate}
              />
            </div>
          </Card>

          {/* Line Items */}
          <Card className="overflow-hidden">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Equipment &amp; Services</h2>
                <p className="text-sm text-slate-500 dark:text-zinc-400">Up to 3 items fit cleanly on a single A4 page.</p>
              </div>
              <Button type="button" variant="outline" size="sm" leftIcon={<Plus size={15} />} onClick={addRow} className="w-full shrink-0 sm:w-auto">
                Add Item
              </Button>
            </div>

            <div className="space-y-4">
              {form.items.map((item, idx) => {
                const rowErr = errors.rows?.[item.id];
                return (
                  <div key={item.id} className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 sm:p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        <Package size={14} /> Item #{idx + 1}
                      </span>
                      {form.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRow(item.id)}
                          aria-label={`Remove item ${idx + 1}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col gap-4 sm:flex-row">
                      <ItemImagePicker value={item.imageUrl} onChange={(url) => updateRow(item.id, { imageUrl: url })} itemLabel={`Item #${idx + 1}`} />
                      <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-6">
                        <InputField
                          label="Description / Specifications"
                          required
                          placeholder="e.g. Hikvision 4MP ColorVu Dome Camera"
                          value={item.description}
                          onChange={(e) => updateRow(item.id, { description: e.target.value })}
                          error={rowErr?.description}
                          containerClassName="sm:col-span-6"
                        />
                        <InputField
                          label="Warranty"
                          placeholder="1 Year"
                          value={item.warranty}
                          onChange={(e) => updateRow(item.id, { warranty: e.target.value })}
                          containerClassName="sm:col-span-2"
                        />
                        <InputField
                          label="Qty"
                          type="number"
                          min={0.01}
                          step="any"
                          required
                          value={item.quantity}
                          onChange={(e) => updateRow(item.id, { quantity: e.target.value })}
                          error={rowErr?.quantity}
                          containerClassName="sm:col-span-2"
                        />
                        <InputField
                          label="Unit Price (LKR)"
                          type="number"
                          min={0}
                          step="any"
                          required
                          value={item.unitPrice}
                          onChange={(e) => updateRow(item.id, { unitPrice: e.target.value })}
                          error={rowErr?.unitPrice}
                          containerClassName="sm:col-span-2"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Terms & Payment Details */}
          <Card>
            <CardHeader title="Terms & Payment" description="Printed at the bottom of the invoice." />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextAreaField
                label="Terms & Notes"
                rows={4}
                value={form.notes}
                onChange={(e) => update({ notes: e.target.value })}
              />
              <TextAreaField
                label="Payment Details"
                rows={4}
                value={form.paymentDetails}
                onChange={(e) => update({ paymentDetails: e.target.value })}
              />
            </div>
          </Card>
        </div>

        {/* Right Summary Column */}
        <div className="space-y-6">
          <Card className="sticky top-24">
            <CardHeader title="Summary & Status" icon={<Calculator size={18} />} />
            <div className="space-y-4">
              <SelectField
                label="Invoice Status"
                value={form.status}
                onChange={(v) => update({ status: v as FormState['status'] })}
                options={[
                  { value: 'unpaid', label: 'Unpaid', dot: 'bg-sky-500' },
                  { value: 'paid', label: 'Paid', dot: 'bg-emerald-500' },
                  { value: 'cancelled', label: 'Cancelled', dot: 'bg-zinc-400' },
                ]}
              />

              <SelectField
                label="Payment Method"
                value={form.paymentMethod}
                onChange={(v) => update({ paymentMethod: v })}
                options={[
                  { value: '', label: 'Not specified' },
                  { value: 'Bank Transfer', label: 'Bank Transfer' },
                  { value: 'Cash', label: 'Cash' },
                  { value: 'Cheque', label: 'Cheque' },
                  { value: 'Card', label: 'Card' },
                ]}
              />

              <div className="grid grid-cols-2 gap-2">
                <SelectField
                  label="Discount Type"
                  value={form.discountType}
                  onChange={(v) => update({ discountType: v as DiscountType })}
                  options={[
                    { value: 'percentage', label: '%' },
                    { value: 'fixed', label: 'LKR' },
                  ]}
                />
                <InputField
                  label="Discount"
                  type="number"
                  min={0}
                  step="any"
                  value={form.discountValue}
                  onChange={(e) => update({ discountValue: e.target.value })}
                  error={errors.discount}
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-sm dark:border-zinc-800 dark:bg-zinc-900/50">
                <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                  <span>Subtotal</span>
                  <span className="font-medium tabular-nums text-slate-900 dark:text-zinc-100">{formatCurrency(totals.subtotal)}</span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                    <span>Discount</span>
                    <span className="font-medium tabular-nums text-rose-600">− {formatCurrency(totals.discountAmount)}</span>
                  </div>
                )}
                {form.tax.ssclEnabled && (
                  <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                    <span>SSCL ({form.tax.ssclRate}%)</span>
                    <span className="font-medium tabular-nums text-slate-900 dark:text-zinc-100">{formatCurrency(totals.ssclAmount)}</span>
                  </div>
                )}
                {form.tax.vatEnabled && (
                  <div className="flex justify-between text-slate-600 dark:text-zinc-400">
                    <span>VAT ({form.tax.vatRate}%)</span>
                    <span className="font-medium tabular-nums text-slate-900 dark:text-zinc-100">{formatCurrency(totals.vatAmount)}</span>
                  </div>
                )}
                <div className={cn('flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold dark:border-zinc-700')}>
                  <span className="text-slate-900 dark:text-white">Grand Total</span>
                  <span className="tabular-nums text-brand-700 dark:text-brand-400">{formatCurrency(totals.grandTotal)}</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                <span className="font-semibold">In Words:</span> {amountToWords(totals.grandTotal)}
              </p>

              <Button type="submit" loading={saving} className="w-full" leftIcon={<Save size={16} />}>
                {saving ? 'Saving…' : isEdit ? 'Update Invoice' : 'Save Invoice'}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ClientFormModal isOpen={clientModalOpen} onClose={() => setClientModalOpen(false)} onSubmit={handleAddClient} />
    </form>
  );
}
