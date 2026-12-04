import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, CircleCheck, CircleX, Download, Mail, MapPin, MessageCircle, Pencil, Phone, Printer, Receipt, ShieldCheck, Trash2,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { SelectField } from '../../components/ui/SelectField';
import { Modal } from '../../components/ui/Modal';
import { buttonVariants } from '../../components/ui/button-variants';
import { EmailModal } from '../../components/modals/EmailModal';
import { WhatsAppModal } from '../../components/modals/WhatsAppModal';
import { BRAND, DEFAULT_SETTINGS } from '../../config/constants';
import { useAppData } from '../../hooks/useAppData';
import { useSettings } from '../../hooks/useSettings';
import { downloadPdfFile } from '../../lib/api';
import { amountToWords, formatCurrency, formatNumber } from '../../utils/formatters';
import { lineTotal } from '../../utils/calculations';
import { ItemThumbnail } from '../../features/quotations/ItemImage';
import { formatDate } from '../../utils/date';

const LEGACY_COMPANY_NAMES = new Set(['QuotePro (Pvt) Ltd', 'My Company (Pvt) Ltd']);
const LEGACY_ADDRESSES = new Set(['No. 42, Galle Road\nColombo 03', 'No. 42, Galle Road, Colombo 03']);
const LEGACY_PHONES = new Set(['+94 11 234 5678']);
const LEGACY_EMAILS = new Set(['hello@quotepro.lk']);

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { invoices, quotations, setInvoiceStatus, deleteInvoice } = useAppData();
  const { settings } = useSettings();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [emailOpen, setEmailOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');

  const inv = invoices.find((i) => i.id === id);
  const linkedQuote = inv?.quotationId ? quotations.find((q) => q.id === inv.quotationId) : undefined;
  const company = settings.company;

  if (!inv) {
    return (
      <Card>
        <EmptyState
          icon={<Receipt size={28} />}
          title="Invoice not found"
          description="It may have been deleted, or the link is wrong."
          action={<Link to="/system/invoices" className={buttonVariants({ variant: 'outline' })}>Back to invoices</Link>}
        />
      </Card>
    );
  }

  const companyName = company.name && !LEGACY_COMPANY_NAMES.has(company.name) ? company.name : BRAND.name;
  const companyLogo = company.logo || BRAND.logo;
  const companyAddress = company.address && !LEGACY_ADDRESSES.has(company.address) ? company.address : BRAND.address;
  const primaryPhone = company.phone && !LEGACY_PHONES.has(company.phone) ? company.phone : BRAND.phone;
  const secondaryPhone = company.secondaryPhone ?? BRAND.secondaryPhone;
  const combinedPhones = [primaryPhone, secondaryPhone].filter((p) => Boolean(p && p.trim())).join(' / ');
  const companyEmail = company.email && !LEGACY_EMAILS.has(company.email) ? company.email : BRAND.email;
  const companyHours = company.businessHours || BRAND.businessHours;
  const defaultWarranty = settings.quotation.defaultWarranty || DEFAULT_SETTINGS.quotation.defaultWarranty || '1 Year';
  const paymentDetails = inv.paymentDetails || settings.quotation.paymentDetails || DEFAULT_SETTINGS.quotation.paymentDetails || '';

  const clientInfo = inv.client ?? {
    companyName: inv.clientName,
    contactName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
  };

  const items =
    inv.items && inv.items.length > 0
      ? inv.items
      : [
          {
            id: 'summary-1',
            description: inv.quotationNumber || linkedQuote?.quoteNumber
              ? `Services & Equipment per Quotation ${inv.quotationNumber || linkedQuote?.quoteNumber}`
              : `Invoice ${inv.invoiceNumber} — Consolidated Amount`,
            warranty: defaultWarranty,
            quantity: 1,
            unitPrice: inv.amount,
          },
        ];

  const totals = inv.totals ?? {
    subtotal: inv.amount,
    discountAmount: 0,
    netAmount: inv.amount,
    ssclAmount: 0,
    vatAmount: 0,
    grandTotal: inv.amount,
  };
  const tax = inv.tax ?? { vatEnabled: false, vatRate: 18, ssclEnabled: false, ssclRate: 2.5 };
  const installationSite =
    inv.installationSite?.trim() ||
    [clientInfo.address, clientInfo.city].filter(Boolean).join(', ') ||
    'As per client billing address';
  const compact = items.length <= 3;

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setPdfError('');
    try {
      await downloadPdfFile(`/system/invoices/${inv.id}/pdf`, `${inv.invoiceNumber}.pdf`);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Failed to generate PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleRecordPayment = async () => {
    await setInvoiceStatus(inv.id, 'paid', paymentMethod);
    setPayModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 print:m-0 print:max-w-none print:space-y-0">
      {/* Action bar */}
      <div className="glass no-print flex flex-col gap-3 rounded-2xl p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/system/invoices" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800" aria-label="Back to invoices">
            <ArrowLeft size={18} />
          </Link>
          <span className="font-semibold text-slate-900 dark:text-zinc-100">{inv.invoiceNumber}</span>
          <StatusBadge status={inv.status} />
          {(inv.quotationNumber || linkedQuote) && (
            <Link
              to={`/system/quotations/${inv.quotationId}`}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-brand-700 hover:underline dark:bg-zinc-800 dark:text-brand-300"
            >
              Ref: {inv.quotationNumber || linkedQuote?.quoteNumber}
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inv.status !== 'paid' && inv.status !== 'cancelled' && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<CircleCheck size={15} className="text-emerald-500" />}
              onClick={() => {
                setPaymentMethod(inv.paymentMethod || 'Bank Transfer');
                setPayModalOpen(true);
              }}
            >
              Mark Paid
            </Button>
          )}
          {inv.status === 'paid' && (
            <Button size="sm" variant="outline" onClick={() => setInvoiceStatus(inv.id, 'unpaid')}>
              Mark Unpaid
            </Button>
          )}
          {inv.status === 'unpaid' && (
            <Button size="sm" variant="outline" leftIcon={<CircleX size={15} className="text-zinc-500" />} onClick={() => setInvoiceStatus(inv.id, 'cancelled')}>
              Cancel
            </Button>
          )}

          <Link to={`/system/invoices/${inv.id}/edit`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <Pencil size={15} aria-hidden /> Edit
          </Link>

          <Button size="sm" loading={downloadingPdf} leftIcon={<Download size={15} />} onClick={handleDownloadPdf}>
            {downloadingPdf ? 'Generating…' : 'Download PDF'}
          </Button>

          <Button size="sm" variant="outline" leftIcon={<Printer size={15} />} onClick={() => window.print()}>
            Print
          </Button>

          <Button size="sm" variant="outline" leftIcon={<Mail size={15} />} onClick={() => setEmailOpen(true)}>
            Email
          </Button>

          <button
            type="button"
            onClick={() => setWhatsappOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <MessageCircle size={15} aria-hidden />
            WhatsApp
          </button>

          {inv.status !== 'paid' && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete invoice"
              title="Delete"
              className="hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
            >
              <Trash2 size={17} />
            </Button>
          )}
        </div>
      </div>

      {pdfError && (
        <div role="alert" className="no-print rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {pdfError}
        </div>
      )}

      {/* Executive A4 Document — Single-Page Optimized for <= 3 items */}
      <article className="quotation-sheet overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-glass-lg print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
        <div className="h-2 bg-gradient-to-r from-[#0F294A] via-[#1E3A8A] to-[#C81E1E]" />

        <div className={compact ? 'p-3.5 sm:p-8 print:p-0 print:pt-3' : 'p-3.5 sm:p-10 print:p-0 print:pt-4'}>
          <header className="flex flex-col justify-between gap-6 border-b-2 border-[#0F294A]/15 pb-5 sm:flex-row sm:items-start print:flex-row print:items-start print:gap-5 print:pb-3">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start print:flex-row print:items-start print:gap-3">
              <img
                src={companyLogo}
                alt={`${companyName} logo`}
                className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1 shadow-sm print:h-14 print:w-14"
              />
              <div className="space-y-1">
                <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#0F294A] print:text-lg">
                  {companyName}
                </h1>
                <p className="flex items-start gap-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600 print:text-[11px]">
                  <MapPin size={13} className="mt-0.5 shrink-0 text-[#C81E1E]" aria-hidden />
                  <span>{companyAddress}</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 print:text-[11px]">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={12} className="text-[#C81E1E]" aria-hidden />
                    {combinedPhones}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={12} className="text-[#C81E1E]" aria-hidden />
                    {companyEmail}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  <span>Hours: {companyHours}</span>
                  {company.tin && <span>· TIN: {company.tin}</span>}
                  {company.vatRegNo && <span>· VAT Reg: {company.vatRegNo}</span>}
                </div>
              </div>
            </div>

            <div className="shrink-0 sm:min-w-[230px] sm:text-right print:min-w-[215px] print:text-right">
              <div className="inline-block rounded-lg bg-[#0F294A] px-4 py-1 text-xs font-bold uppercase tracking-[0.22em] text-white">
                Invoice
              </div>
              <dl className="mt-2.5 grid grid-cols-[auto_auto] gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs sm:justify-end print:justify-end print:p-2.5 print:text-[11px]">
                <dt className="font-semibold text-slate-500">Invoice No</dt>
                <dd className="font-bold text-[#0F294A]">{inv.invoiceNumber}</dd>
                {(inv.quotationNumber || linkedQuote?.quoteNumber) && (
                  <>
                    <dt className="font-medium text-slate-500">Quotation Ref</dt>
                    <dd className="font-semibold text-slate-800">{inv.quotationNumber || linkedQuote?.quoteNumber}</dd>
                  </>
                )}
                <dt className="font-medium text-slate-500">Issue Date</dt>
                <dd className="font-medium text-slate-800">{formatDate(inv.issueDate)}</dd>
                <dt className="font-medium text-slate-500">Due Date</dt>
                <dd className="font-semibold text-[#C81E1E]">{formatDate(inv.dueDate)}</dd>
                <dt className="font-medium text-slate-500">Status</dt>
                <dd className="flex sm:justify-end print:justify-end">
                  <StatusBadge status={inv.status} />
                </dd>
              </dl>
            </div>
          </header>

          <section className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 print:mt-3 print:grid-cols-2 print:p-3 print-avoid-break">
            <div className="border-l-4 border-[#0F294A] pl-3.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#0F294A]">Customer / Billing Details</h2>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{clientInfo.companyName}</p>
              <div className="mt-1 space-y-0.5 text-xs leading-relaxed text-slate-600 print:text-[11px]">
                {clientInfo.contactName && <p><span className="font-medium text-slate-700">Attn:</span> {clientInfo.contactName}</p>}
                {clientInfo.phone && <p><span className="font-medium text-slate-700">Contact:</span> {clientInfo.phone}</p>}
                {clientInfo.email && <p><span className="font-medium text-slate-700">Email:</span> {clientInfo.email}</p>}
                {(clientInfo.address || clientInfo.city) && (
                  <p><span className="font-medium text-slate-700">Address:</span> {[clientInfo.address, clientInfo.city].filter(Boolean).join(', ')}</p>
                )}
              </div>
            </div>

            <div className="border-l-4 border-[#C81E1E] pl-3.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#C81E1E]">Installation Site &amp; Payment Info</h2>
              <div className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-600 print:text-[11px]">
                <p><span className="font-semibold text-slate-800">Site Location:</span> {installationSite}</p>
                <p><span className="font-semibold text-slate-800">Payment Method:</span> {inv.paymentMethod || 'Bank Transfer / Cash'}</p>
                {inv.paidAt && <p><span className="font-semibold text-slate-800">Paid On:</span> {formatDate(inv.paidAt.slice(0, 10))}</p>}
                <p><span className="font-semibold text-slate-800">Currency:</span> Sri Lankan Rupees (LKR)</p>
              </div>
            </div>
          </section>

          {/* Itemized Table with Product Images */}
          <div className="mt-4 overflow-x-auto print:mt-3 print:overflow-visible">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs print:w-full print:min-w-0 print:text-[11px]">
              <thead>
                <tr className="bg-[#0F294A] text-white">
                  <th scope="col" className="w-10 rounded-tl-lg px-2.5 py-2.5 text-center font-bold print:py-2">Item #</th>
                  <th scope="col" className="px-2.5 py-2.5 font-bold print:py-2">Description / Specifications</th>
                  <th scope="col" className="w-28 px-2.5 py-2.5 text-center font-bold print:w-24 print:py-2">Warranty</th>
                  <th scope="col" className="w-14 px-2.5 py-2.5 text-center font-bold print:w-12 print:py-2">Qty</th>
                  <th scope="col" className="w-28 px-2.5 py-2.5 text-right font-bold print:w-24 print:py-2">Unit Price (LKR)</th>
                  <th scope="col" className="w-28 rounded-tr-lg px-2.5 py-2.5 text-right font-bold print:w-24 print:py-2">Line Total (LKR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 border-x border-b border-slate-200">
                {items.map((item, i) => (
                  <tr key={item.id} className={i % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                    <td className="px-2.5 py-2.5 text-center font-semibold text-slate-500 print:py-2">{i + 1}</td>
                    <td className="px-2.5 py-2.5 font-medium text-slate-900 print:py-2">
                      <div className="flex items-center gap-2.5 print:gap-2">
                        <ItemThumbnail url={item.imageUrl} alt={item.description} eager className="h-9 w-9 shrink-0 print:h-8 print:w-8" />
                        <span className="whitespace-pre-line">{item.description}</span>
                      </div>
                    </td>
                    <td className="px-2.5 py-2.5 text-center text-slate-600 print:py-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        <ShieldCheck size={11} className="shrink-0 text-[#0F294A]" aria-hidden />
                        {item.warranty || defaultWarranty}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-medium text-slate-700 print:py-2">{formatNumber(item.quantity)}</td>
                    <td className="px-2.5 py-2.5 text-right text-slate-700 print:py-2">{formatCurrency(item.unitPrice, { symbol: '' })}</td>
                    <td className="px-2.5 py-2.5 text-right font-semibold text-slate-900 print:py-2">{formatCurrency(lineTotal(item), { symbol: '' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Totals */}
          <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-start print:mt-3 print:flex-row print:items-start print:gap-4 print-avoid-break">
            <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-700 print:text-[11px]">
              <span className="font-bold uppercase tracking-wide text-[#0F294A]">Amount in Words: </span>
              <span className="font-medium">{amountToWords(inv.amount)}</span>
            </div>

            <dl className="w-full space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs sm:max-w-xs print:w-64 print:shrink-0 print:p-2.5 print:text-[11px]">
              <TotalRow label="Subtotal" value={formatCurrency(totals.subtotal)} />
              {totals.discountAmount > 0 && (
                <>
                  <TotalRow
                    label={inv.discountType === 'percentage' ? `Discount (${inv.discountValue}%)` : 'Discount'}
                    value={`− ${formatCurrency(totals.discountAmount)}`}
                  />
                  <TotalRow label="Net Amount" value={formatCurrency(totals.netAmount)} />
                </>
              )}
              {tax.ssclEnabled && <TotalRow label={`SSCL (${tax.ssclRate}%)`} value={formatCurrency(totals.ssclAmount)} />}
              {tax.vatEnabled && <TotalRow label={`VAT (${tax.vatRate}%)`} value={formatCurrency(totals.vatAmount)} />}
              <div className="flex items-center justify-between gap-4 border-t-2 border-[#0F294A] pt-2">
                <dt className="text-xs font-extrabold uppercase tracking-wide text-[#0F294A]">Grand Total</dt>
                <dd className="text-lg font-extrabold tabular-nums text-[#C81E1E] print:text-base">{formatCurrency(inv.amount)}</dd>
              </div>
            </dl>
          </div>

          {/* Terms & Payment Details */}
          <div className="mt-5 grid grid-cols-1 gap-5 border-t border-slate-200 pt-4 sm:grid-cols-2 print:mt-3 print:grid-cols-2 print:pt-3 print-avoid-break">
            <div>
              <h3 className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#0F294A]">Terms &amp; Notes</h3>
              <p className="whitespace-pre-line text-[11px] leading-relaxed text-slate-600">{inv.notes || settings.quotation.notes || '—'}</p>
            </div>
            <div>
              <h3 className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#0F294A]">Payment Details</h3>
              <p className="whitespace-pre-line text-[11px] leading-relaxed text-slate-600">{paymentDetails || '—'}</p>
            </div>
          </div>

          {/* Signatures */}
          <footer className="mt-6 grid grid-cols-1 gap-8 border-t border-slate-200 pt-5 text-xs sm:grid-cols-2 print:mt-4 print:grid-cols-2 print:pt-3 print-avoid-break">
            <div className="flex flex-col items-start">
              <div className="mt-6 w-52 border-b-2 border-slate-400 print:mt-5" />
              <p className="mt-1.5 font-bold text-slate-800">Customer / Receiver Signature</p>
              <p className="text-[11px] text-slate-500">Name &amp; Date: ___________________________</p>
            </div>
            <div className="flex flex-col items-start sm:items-end print:items-end">
              <div className="mt-6 w-52 border-b-2 border-[#0F294A] print:mt-5" />
              <div className="mt-1.5 sm:text-right print:text-right">
                <p className="font-bold text-[#0F294A]">Authorized Signature</p>
                <p className="text-[11px] text-slate-600">For {companyName}</p>
              </div>
            </div>
          </footer>
        </div>
      </article>

      {/* Record Payment Modal */}
      <Modal
        isOpen={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        title={`Mark ${inv.invoiceNumber} as Paid`}
        description="Select the payment method used by the customer."
        size="sm"
      >
        <div className="space-y-4">
          <SelectField
            label="Payment Method"
            value={paymentMethod}
            onChange={setPaymentMethod}
            options={[
              { value: 'Bank Transfer', label: 'Bank Transfer' },
              { value: 'Cash', label: 'Cash' },
              { value: 'Cheque', label: 'Cheque' },
              { value: 'Card', label: 'Card' },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setPayModalOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleRecordPayment}>Confirm Payment</Button>
          </div>
        </div>
      </Modal>

      <EmailModal
        isOpen={emailOpen}
        onClose={() => setEmailOpen(false)}
        docType="invoice"
        docId={inv.id}
        docNumber={inv.invoiceNumber}
        defaultTo={clientInfo.email}
        defaultSubject={`Invoice ${inv.invoiceNumber} from ${companyName}`}
        defaultMessage={`Dear ${clientInfo.contactName || clientInfo.companyName},\n\nPlease find attached our invoice ${inv.invoiceNumber} for ${formatCurrency(inv.amount)}, due on ${formatDate(inv.dueDate)}.\n\nThank you,\n${companyName}\n${combinedPhones}`}
      />

      <WhatsAppModal
        isOpen={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        docType="invoice"
        docId={inv.id}
        docNumber={inv.invoiceNumber}
        clientName={clientInfo.contactName || clientInfo.companyName}
        clientPhone={clientInfo.phone}
        totalAmount={inv.amount}
        dueOrValidDate={inv.dueDate}
        itemSummary={items.map((i) => `${i.description} (x${i.quantity})`).slice(0, 2).join(', ')}
      />

      <ConfirmDialog
        isOpen={confirmDelete}
        title="Delete invoice?"
        message={`${inv.invoiceNumber} for ${inv.clientName} will be permanently deleted.`}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteInvoice(inv.id);
          navigate('/system/invoices', { replace: true });
        }}
      />
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-200/70 pb-1 text-slate-600">
      <dt>{label}</dt>
      <dd className="font-medium tabular-nums text-slate-900">{value}</dd>
    </div>
  );
}
