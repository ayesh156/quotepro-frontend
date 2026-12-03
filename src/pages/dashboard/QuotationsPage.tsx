import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Eye, FileText, Filter, Loader2, Mail, MessageCircle, Pencil, Plus, Receipt, Search,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { InputField } from '../../components/ui/InputField';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { buttonVariants } from '../../components/ui/button-variants';
import { EmailModal } from '../../components/modals/EmailModal';
import { WhatsAppModal } from '../../components/modals/WhatsAppModal';
import { BRAND } from '../../config/constants';
import { useAppData } from '../../hooks/useAppData';
import { useSettings } from '../../hooks/useSettings';
import { downloadPdfFile } from '../../lib/api';
import { formatCurrency } from '../../utils/formatters';
import { formatDate } from '../../utils/date';
import { statusStyles } from '../../styles/colors';
import { QUOTATION_STATUSES, type Quotation, type QuotationStatus } from '../../types/quotation';
import { cn } from '../../lib/cn';

const PAGE_SIZE = 10;

type SortKey = 'quoteNumber' | 'client' | 'issueDate' | 'amount';
type SortDir = 'asc' | 'desc';

const sortValue: Record<SortKey, (q: Quotation) => string | number> = {
  quoteNumber: (q) => q.quoteNumber,
  client: (q) => q.client.companyName.toLowerCase(),
  issueDate: (q) => q.issueDate,
  amount: (q) => q.totals.grandTotal,
};

function isStatus(value: string | null): value is QuotationStatus {
  return !!value && (QUOTATION_STATUSES as readonly string[]).includes(value);
}

function SortHeader({
  label,
  column,
  sort,
  onSort,
  align = 'left',
}: {
  label: string;
  column: SortKey;
  sort: { key: SortKey; dir: SortDir };
  onSort: (key: SortKey) => void;
  align?: 'left' | 'right';
}) {
  const active = sort.key === column;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={cn('px-5 py-3.5 font-medium', align === 'right' && 'text-right')}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          'inline-flex items-center gap-1.5 uppercase tracking-wide transition hover:text-slate-800 dark:hover:text-zinc-200',
          active && 'text-slate-800 dark:text-zinc-200',
        )}
      >
        {label}
        <Icon size={13} aria-hidden className={active ? 'opacity-100' : 'opacity-40'} />
      </button>
    </th>
  );
}

export default function QuotationsPage() {
  const { quotations, convertQuotationToInvoice } = useAppData();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get('status');
  const statusFilter: QuotationStatus | 'all' = isStatus(statusParam) ? statusParam : 'all';

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'issueDate', dir: 'desc' });
  const [page, setPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [emailQuote, setEmailQuote] = useState<Quotation | null>(null);
  const [whatsappQuote, setWhatsappQuote] = useState<Quotation | null>(null);

  const companyName = settings.company.name || BRAND.name;
  const phones = [settings.company.phone || BRAND.phone, settings.company.secondaryPhone || BRAND.secondaryPhone]
    .filter((p) => Boolean(p && p.trim()))
    .join(' / ');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = quotations.filter((q) => {
      const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
      const matchesSearch =
        !term ||
        q.quoteNumber.toLowerCase().includes(term) ||
        q.client.companyName.toLowerCase().includes(term) ||
        q.client.contactName.toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
    const get = sortValue[sort.key];
    return list.sort((a, b) => {
      const av = get(a);
      const bv = get(b);
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [quotations, search, statusFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const firstShown = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const lastShown = Math.min(currentPage * PAGE_SIZE, filtered.length);

  const handleSort = (key: SortKey) => {
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'client' || key === 'quoteNumber' ? 'asc' : 'desc' }));
    setPage(1);
  };

  const setStatusFilter = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete('status');
    else next.set('status', value);
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
  };

  const handleDownloadPdf = async (q: Quotation) => {
    setDownloadingId(q.id);
    setActionError('');
    try {
      await downloadPdfFile(`/system/quotations/${q.id}/pdf`, `${q.quoteNumber}.pdf`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to download PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConvert = async (q: Quotation) => {
    setConvertingId(q.id);
    setActionError('');
    try {
      const inv = await convertQuotationToInvoice(q.id, { dueInDays: 14 });
      navigate(`/system/invoices/${inv.id}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not convert quotation to invoice');
    } finally {
      setConvertingId(null);
    }
  };

  const actionClass =
    'rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quotations"
        description="Create, track and manage the quotations you send to clients."
        actions={
          <Link to="/system/quotations/new" className={buttonVariants({ className: 'w-full sm:w-auto' })}>
            <Plus size={18} aria-hidden />
            New Quotation
          </Link>
        }
      />

      {actionError && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {actionError}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <InputField
          aria-label="Search quotations"
          type="search"
          icon={<Search size={16} />}
          placeholder="Search by quotation no or client…"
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
          value={statusFilter}
          onChange={(v) => setStatusFilter(v || 'all')}
          containerClassName="sm:w-52"
          searchPlaceholder="Search status…"
          options={[
            { value: 'all', label: 'All statuses' },
            ...QUOTATION_STATUSES.map((s) => ({ value: s, label: statusStyles[s].label, dot: statusStyles[s].dot })),
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <Card flush className="overflow-hidden">
          <EmptyState
            icon={<FileText size={28} />}
            title={quotations.length === 0 ? 'No quotations yet' : 'No quotations match your filters'}
            description={quotations.length === 0 ? 'Create your first quotation to get started.' : 'Try a different search term or status.'}
            action={
              quotations.length === 0 ? (
                <Link to="/system/quotations/new" className={buttonVariants()}>
                  <Plus size={18} aria-hidden /> New Quotation
                </Link>
              ) : (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          {/* Mobile Card List View (< md) */}
          <div className="block space-y-3 md:hidden">
            {pageItems.map((q) => (
              <div key={q.id} className="glass rounded-2xl p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`/system/quotations/${q.id}`} className="text-base font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400">
                      {q.quoteNumber}
                    </Link>
                    <p className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-zinc-200">{q.client.companyName}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-zinc-400">{q.client.contactName}</p>
                  </div>
                  <StatusBadge status={q.status} />
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs dark:border-zinc-800/80">
                  <div>
                    <span className="text-slate-500 dark:text-zinc-400">Issued: </span>
                    <span className="font-medium text-slate-700 dark:text-zinc-300">{formatDate(q.issueDate)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(q.totals.grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 dark:border-zinc-800/80">
                  <Link
                    to={`/system/quotations/${q.id}`}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white/80 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Eye size={14} /> View
                  </Link>
                  <button
                    type="button"
                    disabled={downloadingId === q.id}
                    onClick={() => handleDownloadPdf(q)}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-700 px-3 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
                  >
                    {downloadingId === q.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setWhatsappQuote(q)}
                    aria-label={`WhatsApp ${q.quoteNumber}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailQuote(q)}
                    aria-label={`Email ${q.quoteNumber}`}
                    className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white/80 px-2.5 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-300"
                  >
                    <Mail size={14} />
                  </button>
                  <Link
                    to={`/system/quotations/${q.id}/edit`}
                    aria-label={`Edit ${q.quoteNumber}`}
                    className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white/80 px-2.5 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-300"
                  >
                    <Pencil size={14} />
                  </Link>
                  {q.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={convertingId === q.id}
                      onClick={() => handleConvert(q)}
                      aria-label={`Convert ${q.quoteNumber} to invoice`}
                      title="Convert to Invoice"
                      className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-brand-200 bg-brand-50 px-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
                    >
                      {convertingId === q.id ? <Loader2 size={14} className="animate-spin" /> : <Receipt size={14} />}
                      Invoice
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop/Tablet Table View (>= md) */}
          <Card flush className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="border-b border-slate-200/70 bg-slate-50/60 text-xs text-slate-500 dark:border-zinc-800/70 dark:bg-zinc-900/40 dark:text-zinc-400">
                  <tr>
                    <SortHeader label="Quotation No" column="quoteNumber" sort={sort} onSort={handleSort} />
                    <SortHeader label="Client" column="client" sort={sort} onSort={handleSort} />
                    <SortHeader label="Date" column="issueDate" sort={sort} onSort={handleSort} />
                    <SortHeader label="Amount (LKR)" column="amount" sort={sort} onSort={handleSort} align="right" />
                    <th scope="col" className="px-5 py-3.5 font-medium uppercase tracking-wide">Status</th>
                    <th scope="col" className="px-5 py-3.5 text-right font-medium uppercase tracking-wide">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                  {pageItems.map((q) => (
                    <tr key={q.id} className="transition-colors hover:bg-slate-50/60 dark:hover:bg-zinc-800/30">
                      <td className="px-5 py-4 font-medium">
                        <Link to={`/system/quotations/${q.id}`} className="text-slate-900 hover:text-brand-600 dark:text-zinc-100 dark:hover:text-brand-400">
                          {q.quoteNumber}
                        </Link>
                      </td>
                      <td className="px-5 py-4">
                        <div className="max-w-[16rem] truncate font-medium text-slate-700 dark:text-zinc-200">{q.client.companyName}</div>
                        <div className="text-xs text-slate-500 dark:text-zinc-400">{q.client.contactName}</div>
                      </td>
                      <td className="px-5 py-4 text-slate-500 dark:text-zinc-400">{formatDate(q.issueDate)}</td>
                      <td className="px-5 py-4 text-right font-semibold text-slate-900 dark:text-zinc-100">
                        {formatCurrency(q.totals.grandTotal, { symbol: '' })}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={q.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link to={`/system/quotations/${q.id}`} className={actionClass} title="View" aria-label={`View ${q.quoteNumber}`}>
                            <Eye size={17} />
                          </Link>
                          <Link to={`/system/quotations/${q.id}/edit`} className={actionClass} title="Edit" aria-label={`Edit ${q.quoteNumber}`}>
                            <Pencil size={17} />
                          </Link>
                          {q.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={convertingId === q.id}
                              onClick={() => handleConvert(q)}
                              className={actionClass}
                              title="Convert to Invoice"
                              aria-label={`Convert ${q.quoteNumber} to invoice`}
                            >
                              {convertingId === q.id ? <Loader2 size={17} className="animate-spin" /> : <Receipt size={17} />}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={downloadingId === q.id}
                            onClick={() => handleDownloadPdf(q)}
                            className={actionClass}
                            title="Download PDF"
                            aria-label={`Download ${q.quoteNumber} as PDF`}
                          >
                            {downloadingId === q.id ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setWhatsappQuote(q)}
                            className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
                            title="Send via WhatsApp"
                            aria-label={`Send ${q.quoteNumber} via WhatsApp`}
                          >
                            <MessageCircle size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEmailQuote(q)}
                            className={actionClass}
                            title="Email PDF"
                            aria-label={`Email ${q.quoteNumber}`}
                          >
                            <Mail size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Pagination */}
          <div className="glass flex flex-col items-center justify-between gap-3 rounded-2xl px-5 py-3.5 sm:flex-row">
            <p className="text-sm text-slate-500 dark:text-zinc-400">
              Showing <span className="font-medium text-slate-900 dark:text-white">{firstShown}</span>–
              <span className="font-medium text-slate-900 dark:text-white">{lastShown}</span> of{' '}
              <span className="font-medium text-slate-900 dark:text-white">{filtered.length}</span>
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1} aria-label="Previous page">
                <ChevronLeft size={18} />
              </Button>
              <span className="min-w-[4.5rem] text-center text-sm text-slate-600 dark:text-zinc-300">
                Page {currentPage} / {pageCount}
              </span>
              <Button variant="outline" size="icon" onClick={() => setPage(currentPage + 1)} disabled={currentPage === pageCount} aria-label="Next page">
                <ChevronRight size={18} />
              </Button>
            </div>
          </div>
        </>
      )}

      {emailQuote && (
        <EmailModal
          isOpen={!!emailQuote}
          onClose={() => setEmailQuote(null)}
          docType="quotation"
          docId={emailQuote.id}
          docNumber={emailQuote.quoteNumber}
          defaultTo={emailQuote.client.email}
          defaultSubject={`Quotation ${emailQuote.quoteNumber} from ${companyName}`}
          defaultMessage={`Dear ${emailQuote.client.contactName},\n\nPlease find attached our quotation ${emailQuote.quoteNumber} for ${formatCurrency(emailQuote.totals.grandTotal)}, valid until ${formatDate(emailQuote.validUntil)}.\n\nThank you,\n${companyName}\n${phones}`}
        />
      )}

      {whatsappQuote && (
        <WhatsAppModal
          isOpen={!!whatsappQuote}
          onClose={() => setWhatsappQuote(null)}
          docType="quotation"
          docId={whatsappQuote.id}
          docNumber={whatsappQuote.quoteNumber}
          clientName={whatsappQuote.client.contactName || whatsappQuote.client.companyName}
          clientPhone={whatsappQuote.client.phone}
          totalAmount={whatsappQuote.totals.grandTotal}
          dueOrValidDate={whatsappQuote.validUntil}
          itemSummary={whatsappQuote.items.map((i) => `${i.description} (x${i.quantity})`).slice(0, 2).join(', ')}
        />
      )}
    </div>
  );
}
