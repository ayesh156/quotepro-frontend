import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CircleCheck, CircleX, Download, FileText, Mail, MapPin, MessageCircle, Pencil, Phone, Printer, Receipt, Send, ShieldCheck, Trash2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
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
import type { QuotationStatus } from '../../types/quotation';

const LEGACY_COMPANY_NAMES = new Set(['QuotePro (Pvt) Ltd', 'My Company (Pvt) Ltd']);
const LEGACY_ADDRESSES = new Set(['No. 42, Galle Road\nColombo 03', 'No. 42, Galle Road, Colombo 03']);
const LEGACY_PHONES = new Set(['+94 11 234 5678']);
const LEGACY_EMAILS = new Set(['hello@quotepro.lk']);

export default function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { quotations, setQuotationStatus, deleteQuotation, convertQuotationToInvoice } = useAppData();
  const { settings } = useSettings();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [converting, setConverting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [emailOpen, setEmailOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  const quote = quotations.find((q) => q.id === id);
  const company = settings.company;

  // "Download PDF" from the list opens this page with ?print=1 and starts the print dialog.
  const shouldPrint = searchParams.get('print') === '1';
  useEffect(() => {
    if (!shouldPrint || !quote) return;
    setSearchParams({}, { replace: true });
    const timer = window.setTimeout(() => window.print(), 300);
    return () => window.clearTimeout(timer);
  }, [shouldPrint, quote, setSearchParams]);

  if (!quote) {
    return (
      <Card>
        <EmptyState
          icon={<FileText size={28} />}
          title="Quotation not found"
          description="It may have been deleted, or the link is wrong."
          action={<Link to="/system/quotations" className={buttonVariants({ variant: 'outline' })}>Back to quotations</Link>}
        />
      </Card>
    );
  }

  const { totals, tax } = quote;
  const changeStatus = (status: QuotationStatus) => setQuotationStatus(quote.id, status);

  const companyName =
    company.name && !LEGACY_COMPANY_NAMES.has(company.name) ? company.name : BRAND.name;
  const companyLogo = company.logo || BRAND.logo;
  const companyAddress =
    company.address && !LEGACY_ADDRESSES.has(company.address) ? company.address : BRAND.address;
  const companyPhone =
    company.phone && !LEGACY_PHONES.has(company.phone) ? company.phone : BRAND.phone;
  const secondaryPhone = company.secondaryPhone ?? BRAND.secondaryPhone;
  const combinedPhones = [companyPhone, secondaryPhone].filter((p) => Boolean(p && p.trim())).join(' / ');
  const companyEmail =
    company.email && !LEGACY_EMAILS.has(company.email) ? company.email : BRAND.email;
  const companyHours = company.businessHours || BRAND.businessHours;
  const defaultWarranty = settings.quotation.defaultWarranty || DEFAULT_SETTINGS.quotation.defaultWarranty || '1 Year';
  const paymentDetails = settings.quotation.paymentDetails || DEFAULT_SETTINGS.quotation.paymentDetails || '';
  const installationSite =
    quote.installationSite?.trim() ||
    [quote.client.address, quote.client.city].filter(Boolean).join(', ') ||
    'As per client billing address';

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setActionError('');
    try {
      await downloadPdfFile(`/quotations/${quote.id}/pdf`, `${quote.quoteNumber}.pdf`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to generate PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleConvertToInvoice = async () => {
    setConverting(true);
    setActionError('');
    try {
      const inv = await convertQuotationToInvoice(quote.id, { dueInDays: 14 });
      navigate(`/system/invoices/${inv.id}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not convert quotation to invoice');
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 print:m-0 print:max-w-none print:space-y-0">
      {/* Action bar (not printed) */}
      <div className="glass no-print flex flex-col gap-3 rounded-2xl p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between print:hidden">
        <div className="flex items-center gap-3">
          <Link to="/system/quotations" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800" aria-label="Back to quotations">
            <ArrowLeft size={18} />
          </Link>
          <span className="font-semibold text-slate-900 dark:text-zinc-100">{quote.quoteNumber}</span>
          <StatusBadge status={quote.status} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {quote.status === 'draft' && (
            <Button size="sm" variant="outline" leftIcon={<Send size={15} />} onClick={() => changeStatus('pending')}>
              Submit for approval
            </Button>
          )}
          {quote.status === 'pending' && (
            <>
              <Button size="sm" variant="outline" leftIcon={<CircleCheck size={15} className="text-emerald-500" />} onClick={() => changeStatus('approved')}>
                Mark approved
              </Button>
              <Button size="sm" variant="outline" leftIcon={<CircleX size={15} className="text-rose-500" />} onClick={() => changeStatus('rejected')}>
                Mark rejected
              </Button>
            </>
          )}
          {quote.status !== 'rejected' && (
            <Button size="sm" variant="outline" loading={converting} leftIcon={<Receipt size={15} className="text-brand-600" />} onClick={handleConvertToInvoice}>
              {converting ? 'Converting…' : 'Convert to Invoice'}
            </Button>
          )}
          <Link to={`/system/quotations/${quote.id}/edit`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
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
          <Button size="icon" variant="ghost" onClick={() => setConfirmDelete(true)} aria-label="Delete quotation" title="Delete" className="hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
            <Trash2 size={17} />
          </Button>
        </div>
      </div>

      {actionError && (
        <div role="alert" className="no-print rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {actionError}
        </div>
      )}

      {/* Executive A4 Document — always pure white paper */}
      <article className="quotation-sheet overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-glass-lg print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
        {/* Top brand accent bar */}
        <div className="h-2 bg-gradient-to-r from-[#0F294A] via-[#1E3A8A] to-[#C81E1E]" />

        <div className="p-3.5 sm:p-10 md:p-12 print:p-0 print:pt-5">
          {/* Executive Header — side-by-side in desktop and A4 print */}
          <header className="flex flex-col justify-between gap-8 border-b-2 border-[#0F294A]/15 pb-7 sm:flex-row sm:items-start print:flex-row print:items-start print:gap-6 print:pb-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start print:flex-row print:items-start print:gap-4">
              <img
                src={companyLogo}
                alt={`${companyName} logo`}
                className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1.5 shadow-sm print:h-16 print:w-16"
              />
              <div className="space-y-1.5">
                <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#0F294A] sm:text-2xl print:text-xl">
                  {companyName}
                </h1>
                <p className="flex items-start gap-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600 sm:text-sm print:text-xs">
                  <MapPin size={14} className="mt-0.5 shrink-0 text-[#C81E1E]" aria-hidden />
                  <span>{companyAddress}</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 sm:text-sm print:text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={13} className="text-[#C81E1E]" aria-hidden />
                    {combinedPhones}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail size={13} className="text-[#C81E1E]" aria-hidden />
                    {companyEmail}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span>Hours: {companyHours}</span>
                  {company.tin && <span>· TIN: {company.tin}</span>}
                  {company.vatRegNo && <span>· VAT Reg: {company.vatRegNo}</span>}
                </div>
              </div>
            </div>

            {/* Right Quotation Metadata Block */}
            <div className="shrink-0 sm:min-w-[235px] sm:text-right print:min-w-[220px] print:text-right">
              <div className="inline-block rounded-lg bg-[#0F294A] px-4 py-1.5 text-sm font-bold uppercase tracking-[0.22em] text-white">
                Quotation
              </div>
              <dl className="mt-3 grid grid-cols-[auto_auto] gap-x-5 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs sm:justify-end sm:text-sm print:justify-end print:text-xs">
                <dt className="font-semibold text-slate-500">Quotation No</dt>
                <dd className="font-bold text-[#0F294A]">{quote.quoteNumber}</dd>
                <dt className="font-medium text-slate-500">Issue Date</dt>
                <dd className="font-medium text-slate-800">{formatDate(quote.issueDate)}</dd>
                <dt className="font-medium text-slate-500">Valid Until</dt>
                <dd className="font-semibold text-[#C81E1E]">{formatDate(quote.validUntil)}</dd>
                <dt className="font-medium text-slate-500">Status</dt>
                <dd className="flex sm:justify-end print:justify-end">
                  <StatusBadge status={quote.status} />
                </dd>
              </dl>
            </div>
          </header>

          {/* Client & Site Details Card — Two-Column Grid */}
          <section className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 sm:grid-cols-2 print:mt-5 print:grid-cols-2 print:p-4 print-avoid-break">
            <div className="border-l-4 border-[#0F294A] pl-4">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#0F294A]">Customer / Billing Details</h2>
              <p className="mt-1 text-base font-bold text-slate-900">{quote.client.companyName}</p>
              <div className="mt-1.5 space-y-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm print:text-xs">
                <p>
                  <span className="font-medium text-slate-700">Attn:</span> {quote.client.contactName}
                </p>
                {quote.client.phone && (
                  <p>
                    <span className="font-medium text-slate-700">Contact:</span> {quote.client.phone}
                  </p>
                )}
                {quote.client.email && (
                  <p>
                    <span className="font-medium text-slate-700">Email:</span> {quote.client.email}
                  </p>
                )}
                {(quote.client.address || quote.client.city) && (
                  <p>
                    <span className="font-medium text-slate-700">Address:</span>{' '}
                    {[quote.client.address, quote.client.city].filter(Boolean).join(', ')}
                  </p>
                )}
                {quote.client.taxId && <p className="text-xs text-slate-500">TIN / VAT: {quote.client.taxId}</p>}
              </div>
            </div>

            <div className="border-l-4 border-[#C81E1E] pl-4">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#C81E1E]">Installation Site &amp; Project Info</h2>
              <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm print:text-xs">
                <p>
                  <span className="font-semibold text-slate-800">Site Location:</span>
                  <br />
                  {installationSite}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Validity:</span> {quote.validityDays} Days (until {formatDate(quote.validUntil)})
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Currency:</span> Sri Lankan Rupees (LKR)
                </p>
              </div>
            </div>
          </section>

          {/* Itemized Equipment & Services Table */}
          <div className="mt-6 overflow-x-auto print:mt-5 print:overflow-visible">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm print:w-full print:min-w-0 print:text-xs">
              <thead>
                <tr className="bg-[#0F294A] text-white">
                  <th scope="col" className="w-12 rounded-tl-lg px-3 py-3 text-center font-bold print:w-10 print:px-2 print:py-2.5">Item #</th>
                  <th scope="col" className="px-3 py-3 font-bold print:px-2.5 print:py-2.5">Description / Specifications</th>
                  <th scope="col" className="w-32 px-3 py-3 text-center font-bold print:w-24 print:px-2 print:py-2.5">Warranty</th>
                  <th scope="col" className="w-16 px-3 py-3 text-center font-bold print:w-12 print:px-2 print:py-2.5">Qty</th>
                  <th scope="col" className="w-32 px-3 py-3 text-right font-bold print:w-24 print:px-2 print:py-2.5">Unit Price (LKR)</th>
                  <th scope="col" className="w-32 rounded-tr-lg px-3 py-3 text-right font-bold print:w-28 print:px-2 print:py-2.5">Line Total (LKR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 border-x border-b border-slate-200">
                {quote.items.map((item, i) => (
                  <tr key={item.id} className={i % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                    <td className="px-3 py-3 text-center font-semibold text-slate-500 print:px-2 print:py-2.5">{i + 1}</td>
                    <td className="px-3 py-3 font-medium text-slate-900 print:px-2.5 print:py-2.5">
                      <div className="flex items-center gap-3 print:gap-2">
                        <ItemThumbnail url={item.imageUrl} alt={item.description} eager className="h-11 w-11 shrink-0 print:h-9 print:w-9" />
                        <span className="whitespace-pre-line">{item.description}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center text-slate-600 print:px-2 print:py-2.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 print:text-[11px]">
                        <ShieldCheck size={12} className="shrink-0 text-[#0F294A]" aria-hidden />
                        {item.warranty || defaultWarranty}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-medium text-slate-700 print:px-2 print:py-2.5">{formatNumber(item.quantity)}</td>
                    <td className="px-3 py-3 text-right text-slate-700 print:px-2 print:py-2.5">{formatCurrency(item.unitPrice, { symbol: '' })}</td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900 print:px-2 print:py-2.5">{formatCurrency(lineTotal(item), { symbol: '' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Totals */}
          <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-start print:mt-5 print:flex-row print:items-start print:gap-4 print-avoid-break">
            <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-700 sm:text-sm print:text-xs">
              <span className="font-bold uppercase tracking-wide text-[#0F294A]">Amount in Words: </span>
              <span className="font-medium">{amountToWords(totals.grandTotal)}</span>
            </div>

            <dl className="w-full space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs sm:max-w-sm sm:text-sm print:w-72 print:shrink-0 print:p-3 print:text-xs">
              <TotalRow label="Subtotal" value={formatCurrency(totals.subtotal)} />
              {totals.discountAmount > 0 && (
                <TotalRow
                  label={quote.discountType === 'percentage' ? `Discount (${quote.discountValue}%)` : 'Discount'}
                  value={`− ${formatCurrency(totals.discountAmount)}`}
                />
              )}
              {totals.discountAmount > 0 && <TotalRow label="Net Amount" value={formatCurrency(totals.netAmount)} />}
              {tax.ssclEnabled && <TotalRow label={`SSCL (${tax.ssclRate}%)`} value={formatCurrency(totals.ssclAmount)} />}
              {tax.vatEnabled && <TotalRow label={`VAT (${tax.vatRate}%)`} value={formatCurrency(totals.vatAmount)} />}
              <div className="flex items-center justify-between gap-4 border-t-2 border-[#0F294A] pt-3 print:pt-2">
                <dt className="text-sm font-extrabold uppercase tracking-wide text-[#0F294A]">Grand Total</dt>
                <dd className="text-xl font-extrabold tabular-nums text-[#C81E1E] print:text-lg">{formatCurrency(totals.grandTotal)}</dd>
              </div>
            </dl>
          </div>

          {/* Warranty, Installation Terms & Payment Details */}
          <div className="mt-8 grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 sm:grid-cols-2 print:mt-6 print:grid-cols-2 print:pt-4 print-avoid-break">
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0F294A]">Warranty &amp; Installation Terms</h3>
              <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">{quote.notes || '—'}</p>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0F294A]">Payment Details</h3>
              <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">{paymentDetails || '—'}</p>
            </div>
          </div>

          {/* Signatures */}
          <footer className="mt-10 grid grid-cols-1 gap-10 border-t border-slate-200 pt-8 text-xs sm:grid-cols-2 print:mt-8 print:grid-cols-2 print:pt-6 print-avoid-break">
            <div className="flex flex-col items-start">
              <div className="mt-10 w-56 border-b-2 border-slate-400 print:mt-8" />
              <p className="mt-2 font-bold text-slate-800">Customer Acceptance Signature</p>
              <p className="mt-0.5 text-slate-500">Name &amp; Date: ___________________________</p>
            </div>

            <div className="flex flex-col items-start sm:items-end print:items-end">
              <div className="mt-10 w-56 border-b-2 border-[#0F294A] print:mt-8" />
              <div className="mt-2 sm:text-right print:text-right">
                <p className="font-bold text-[#0F294A]">Authorized Signature</p>
                <p className="mt-0.5 text-slate-600">For {companyName}</p>
              </div>
            </div>
          </footer>
        </div>
      </article>

      <EmailModal
        isOpen={emailOpen}
        onClose={() => setEmailOpen(false)}
        docType="quotation"
        docId={quote.id}
        docNumber={quote.quoteNumber}
        defaultTo={quote.client.email}
        defaultSubject={`Quotation ${quote.quoteNumber} from ${companyName}`}
        defaultMessage={`Dear ${quote.client.contactName},\n\nPlease find attached our quotation ${quote.quoteNumber} for ${formatCurrency(totals.grandTotal)}, valid until ${formatDate(quote.validUntil)}.\n\nThank you,\n${companyName}\n${combinedPhones}`}
      />

      <WhatsAppModal
        isOpen={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        docType="quotation"
        docId={quote.id}
        docNumber={quote.quoteNumber}
        clientName={quote.client.contactName || quote.client.companyName}
        clientPhone={quote.client.phone}
        totalAmount={totals.grandTotal}
        dueOrValidDate={quote.validUntil}
        itemSummary={quote.items.map((i) => `${i.description} (x${i.quantity})`).slice(0, 2).join(', ')}
      />

      <ConfirmDialog
        isOpen={confirmDelete}
        title="Delete quotation?"
        message={`${quote.quoteNumber} for ${quote.client.companyName} will be permanently deleted.`}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteQuotation(quote.id);
          navigate('/system/quotations', { replace: true });
        }}
      />
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-200/70 pb-2 text-slate-600">
      <dt>{label}</dt>
      <dd className="font-medium tabular-nums text-slate-900">{value}</dd>
    </div>
  );
}
