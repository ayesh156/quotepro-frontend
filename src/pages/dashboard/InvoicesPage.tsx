import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CircleAlert, CircleCheck, Clock, Download, Eye, Filter, Loader2, Mail, MessageCircle, Pencil, Plus, Receipt, Search, Trash2,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { InputField } from '../../components/ui/InputField';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Pagination } from '../../components/ui/Pagination';
import { buttonVariants } from '../../components/ui/button-variants';
import { EmailModal } from '../../components/modals/EmailModal';
import { WhatsAppModal } from '../../components/modals/WhatsAppModal';
import { BRAND } from '../../config/constants';
import { useAppData } from '../../hooks/useAppData';
import { useSettings } from '../../hooks/useSettings';
import { downloadPdfFile } from '../../lib/api';
import { formatCurrency } from '../../utils/formatters';
import { formatDate, daysBetween, todayISO } from '../../utils/date';
import { statusStyles } from '../../styles/colors';
import { INVOICE_STATUSES, type Invoice, type InvoiceStatus } from '../../types/invoice';

const PAGE_SIZE = 10;

export default function InvoicesPage() {
  const { invoices, quotations, deleteInvoice } = useAppData();
  const { settings } = useSettings();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<InvoiceStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);
  const [emailInv, setEmailInv] = useState<Invoice | null>(null);
  const [whatsappInv, setWhatsappInv] = useState<Invoice | null>(null);

  const companyName = settings.company.name || BRAND.name;
  const phones = [settings.company.phone || BRAND.phone, settings.company.secondaryPhone || BRAND.secondaryPhone]
    .filter((p) => Boolean(p && p.trim()))
    .join(' / ');

  const totals = useMemo(() => {
    const sum = (s: InvoiceStatus) => invoices.filter((i) => i.status === s).reduce((t, i) => t + i.amount, 0);
    return { paid: sum('paid'), unpaid: sum('unpaid'), overdue: sum('overdue') };
  }, [invoices]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return invoices
      .filter((inv) => status === 'all' || inv.status === status)
      .filter(
        (inv) =>
          !term ||
          inv.invoiceNumber.toLowerCase().includes(term) ||
          inv.clientName.toLowerCase().includes(term) ||
          (inv.client?.contactName ?? '').toLowerCase().includes(term),
      )
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }, [invoices, search, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const today = todayISO();

  const handleDownloadPdf = async (inv: Invoice) => {
    setDownloadingId(inv.id);
    setActionError('');
    try {
      await downloadPdfFile(`/system/invoices/${inv.id}/pdf`, `${inv.invoiceNumber}.pdf`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to download PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  const actionClass =
    'rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description="Create standalone invoices or convert approved quotations and track payments."
        actions={
          <Link to="/system/invoices/new" className={buttonVariants({ className: 'w-full sm:w-auto' })}>
            <Plus size={18} aria-hidden />
            New Invoice
          </Link>
        }
      />

      {actionError && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {actionError}
        </div>
      )}

      <section aria-label="Invoice totals" className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard label="Paid" value={formatCurrency(totals.paid)} icon={<CircleCheck size={20} aria-hidden />} gradient="from-emerald-500 to-teal-500 shadow-emerald-500/25" />
        <StatCard label="Unpaid" value={formatCurrency(totals.unpaid)} icon={<Clock size={20} aria-hidden />} gradient="from-sky-500 to-blue-600 shadow-sky-500/25" />
        <StatCard label="Overdue" value={formatCurrency(totals.overdue)} icon={<CircleAlert size={20} aria-hidden />} gradient="from-rose-500 to-pink-500 shadow-rose-500/25" />
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <InputField
          aria-label="Search invoices"
          type="search"
          icon={<Search size={16} />}
          placeholder="Search by invoice no or client…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          containerClassName="sm:max-w-md"
        />
        <SearchableSelect
          aria-label="Filter by status"
          icon={<Filter size={16} />}
          value={status}
          onChange={(v) => {
            setStatus((v || 'all') as InvoiceStatus | 'all');
            setPage(1);
          }}
          containerClassName="sm:w-48"
          searchPlaceholder="Search status…"
          options={[
            { value: 'all', label: 'All statuses' },
            ...INVOICE_STATUSES.map((s) => ({ value: s, label: statusStyles[s].label, dot: statusStyles[s].dot })),
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <Card flush className="overflow-hidden">
          <EmptyState
            icon={<Receipt size={28} />}
            title="No invoices found"
            description={invoices.length === 0 ? 'Create your first invoice to get started.' : 'Try a different search or status.'}
            action={
              <Link to="/system/invoices/new" className={buttonVariants()}>
                <Plus size={18} aria-hidden /> New Invoice
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          {/* Mobile Card List View (< md) */}
          <div className="block space-y-3 md:hidden">
            {pageItems.map((inv) => {
              const quote = inv.quotationId ? quotations.find((q) => q.id === inv.quotationId) : undefined;
              const linkedQuoteNo = inv.quotationNumber || quote?.quoteNumber;
              const daysLate = inv.status === 'overdue' ? daysBetween(inv.dueDate, today) : 0;

              return (
                <div key={inv.id} className="glass overflow-hidden rounded-2xl p-3.5 shadow-sm sm:p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/system/invoices/${inv.id}`} className="text-base font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400">
                          {inv.invoiceNumber}
                        </Link>
                        {linkedQuoteNo && (
                          <Link
                            to={`/system/quotations/${inv.quotationId}`}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-zinc-800 dark:text-brand-300"
                          >
                            {linkedQuoteNo}
                          </Link>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-zinc-200">{inv.clientName}</p>
                      {inv.client?.contactName && (
                        <p className="truncate text-xs text-slate-500 dark:text-zinc-400">{inv.client.contactName}</p>
                      )}
                    </div>
                    <StatusBadge status={inv.status} />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs dark:border-zinc-800/80">
                    <div>
                      <span className="text-slate-500 dark:text-zinc-400">Due: </span>
                      <span className="font-medium text-slate-700 dark:text-zinc-300">{formatDate(inv.dueDate)}</span>
                      {daysLate > 0 && <span className="ml-1.5 font-semibold text-rose-600 dark:text-rose-400">({daysLate}d late)</span>}
                    </div>
                    <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(inv.amount)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 dark:border-zinc-800/80">
                    <Link
                      to={`/system/invoices/${inv.id}`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/80 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <Eye size={14} /> View
                    </Link>
                    <button
                      type="button"
                      disabled={downloadingId === inv.id}
                      onClick={() => handleDownloadPdf(inv)}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-700 px-3 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
                    >
                      {downloadingId === inv.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setWhatsappInv(inv)}
                      aria-label={`WhatsApp ${inv.invoiceNumber}`}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <MessageCircle size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmailInv(inv)}
                      aria-label={`Email ${inv.invoiceNumber}`}
                      className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white/80 px-2.5 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-300"
                    >
                      <Mail size={14} />
                    </button>
                    <Link
                      to={`/system/invoices/${inv.id}/edit`}
                      aria-label={`Edit ${inv.invoiceNumber}`}
                      className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white/80 px-2.5 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-300"
                    >
                      <Pencil size={14} />
                    </Link>
                    {inv.status !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(inv)}
                        aria-label={`Delete ${inv.invoiceNumber}`}
                        className="inline-flex h-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop/Tablet Table View (>= md) */}
          <Card flush className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="border-b border-slate-200/70 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-500 dark:border-zinc-800/70 dark:bg-zinc-900/40 dark:text-zinc-400">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 font-medium">Invoice No</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Quotation</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Client</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-medium">Amount (LKR)</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Due date</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Status</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                  {pageItems.map((inv) => {
                    const quote = inv.quotationId ? quotations.find((q) => q.id === inv.quotationId) : undefined;
                    const linkedQuoteNo = inv.quotationNumber || quote?.quoteNumber;
                    const daysLate = inv.status === 'overdue' ? daysBetween(inv.dueDate, today) : 0;
                    return (
                      <tr key={inv.id} className="transition-colors hover:bg-slate-50/60 dark:hover:bg-zinc-800/30">
                        <td className="px-5 py-4 font-medium">
                          <Link to={`/system/invoices/${inv.id}`} className="text-slate-900 hover:text-brand-600 dark:text-zinc-100 dark:hover:text-brand-400">
                            {inv.invoiceNumber}
                          </Link>
                        </td>
                        <td className="px-5 py-4">
                          {linkedQuoteNo ? (
                            <Link to={`/system/quotations/${inv.quotationId}`} className="font-medium text-brand-600 hover:underline dark:text-brand-400">
                              {linkedQuoteNo}
                            </Link>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="max-w-[15rem] truncate font-medium text-slate-700 dark:text-zinc-200">{inv.clientName}</div>
                          {inv.client?.contactName && <div className="text-xs text-slate-500 dark:text-zinc-400">{inv.client.contactName}</div>}
                        </td>
                        <td className="px-5 py-4 text-right font-semibold text-slate-900 dark:text-zinc-100">{formatCurrency(inv.amount, { symbol: '' })}</td>
                        <td className="px-5 py-4 text-slate-500 dark:text-zinc-400">
                          {formatDate(inv.dueDate)}
                          {daysLate > 0 && <span className="ml-2 text-xs text-rose-600 dark:text-rose-400">{daysLate}d late</span>}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <Link to={`/system/invoices/${inv.id}`} className={actionClass} title="View" aria-label={`View ${inv.invoiceNumber}`}>
                              <Eye size={17} />
                            </Link>
                            <Link to={`/system/invoices/${inv.id}/edit`} className={actionClass} title="Edit" aria-label={`Edit ${inv.invoiceNumber}`}>
                              <Pencil size={17} />
                            </Link>
                            <button
                              type="button"
                              disabled={downloadingId === inv.id}
                              onClick={() => handleDownloadPdf(inv)}
                              className={actionClass}
                              title="Download PDF"
                              aria-label={`Download ${inv.invoiceNumber} as PDF`}
                            >
                              {downloadingId === inv.id ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setWhatsappInv(inv)}
                              className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
                              title="Send via WhatsApp"
                              aria-label={`Send ${inv.invoiceNumber} via WhatsApp`}
                            >
                              <MessageCircle size={17} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEmailInv(inv)}
                              className={actionClass}
                              title="Email PDF"
                              aria-label={`Email ${inv.invoiceNumber}`}
                            >
                              <Mail size={17} />
                            </button>
                            {inv.status !== 'paid' && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(inv)}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                                title="Delete"
                                aria-label={`Delete ${inv.invoiceNumber}`}
                              >
                                <Trash2 size={17} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Pagination
            currentPage={currentPage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="invoices"
          />
        </>
      )}

      {emailInv && (
        <EmailModal
          isOpen={!!emailInv}
          onClose={() => setEmailInv(null)}
          docType="invoice"
          docId={emailInv.id}
          docNumber={emailInv.invoiceNumber}
          defaultTo={emailInv.client?.email ?? ''}
          defaultSubject={`Invoice ${emailInv.invoiceNumber} from ${companyName}`}
          defaultMessage={`Dear ${emailInv.client?.contactName || emailInv.clientName},\n\nPlease find attached our invoice ${emailInv.invoiceNumber} for ${formatCurrency(emailInv.amount)}, due on ${formatDate(emailInv.dueDate)}.\n\nThank you,\n${companyName}\n${phones}`}
        />
      )}

      {whatsappInv && (
        <WhatsAppModal
          isOpen={!!whatsappInv}
          onClose={() => setWhatsappInv(null)}
          docType="invoice"
          docId={whatsappInv.id}
          docNumber={whatsappInv.invoiceNumber}
          clientName={whatsappInv.client?.contactName || whatsappInv.clientName}
          clientPhone={whatsappInv.client?.phone ?? ''}
          totalAmount={whatsappInv.amount}
          dueOrValidDate={whatsappInv.dueDate}
          itemSummary={whatsappInv.items?.map((i) => `${i.description} (x${i.quantity})`).slice(0, 2).join(', ')}
        />
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete invoice?"
        message={deleteTarget ? `${deleteTarget.invoiceNumber} for ${deleteTarget.clientName} will be permanently deleted.` : ''}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteInvoice(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
