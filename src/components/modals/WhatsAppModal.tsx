import { useEffect, useMemo, useState } from 'react';
import { CircleAlert, Download, ExternalLink, MessageCircle, Phone, RotateCcw } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { InputField } from '../ui/InputField';
import { TextAreaField } from '../ui/TextAreaField';
import { Button } from '../ui/Button';
import { BRAND } from '../../config/constants';
import { useSettings } from '../../hooks/useSettings';
import { downloadPdfFile } from '../../lib/api';
import { formatCurrency } from '../../utils/formatters';
import { formatDate } from '../../utils/date';

/**
 * Normalizes Sri Lankan & international phone numbers for WhatsApp `wa.me/<digits>`.
 * Examples:
 *  - "071 250 0068"   -> "94712500068"
 *  - "+94 71-240-5168" -> "94712405168"
 *  - "712500068"      -> "94712500068"
 */
export function normalizeWhatsAppPhone(raw: string): { normalized: string; valid: boolean; error?: string } {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) {
    return { normalized: '', valid: false, error: 'Enter a phone number to send via WhatsApp.' };
  }
  let normalized = digits;
  if (normalized.startsWith('00')) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith('0') && normalized.length === 10) {
    normalized = `94${normalized.slice(1)}`;
  } else if (normalized.length === 9 && normalized.startsWith('7')) {
    normalized = `94${normalized}`;
  }

  if (normalized.length < 9 || normalized.length > 15) {
    return {
      normalized,
      valid: false,
      error: 'Enter a valid Sri Lankan (e.g. 071 250 0068) or international number.',
    };
  }
  return { normalized, valid: true };
}

export interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  docType: 'quotation' | 'invoice';
  docId: string;
  docNumber: string;
  clientName: string;
  clientPhone?: string;
  totalAmount: number;
  dueOrValidDate: string;
  itemSummary?: string;
}

export function WhatsAppModal({
  isOpen,
  onClose,
  docType,
  docId,
  docNumber,
  clientName,
  clientPhone = '',
  totalAmount,
  dueOrValidDate,
  itemSummary,
}: WhatsAppModalProps) {
  const { settings } = useSettings();
  const company = settings.company;
  const companyName = company.name || BRAND.name;
  const phones = [company.phone || BRAND.phone, company.secondaryPhone || BRAND.secondaryPhone]
    .filter((p) => Boolean(p && p.trim()))
    .join(' / ');

  const [phoneInput, setPhoneInput] = useState(clientPhone);
  const [useCustom, setUseCustom] = useState(!clientPhone);
  const [message, setMessage] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const defaultMessage = useMemo(() => {
    const label = docType === 'quotation' ? 'Quotation' : 'Invoice';
    const dateLabel = docType === 'quotation' ? 'Valid Until' : 'Due Date';
    const lines = [
      `Hello ${clientName || 'Valued Customer'},`,
      '',
      `Please find your *${label} (${docNumber})* from *${companyName}*.`,
      itemSummary ? `Summary: ${itemSummary}` : '',
      `Total Amount: *${formatCurrency(totalAmount)}*`,
      `${dateLabel}: ${formatDate(dueOrValidDate)}`,
      '',
      `For inquiries, contact us on: ${phones}`,
      `Thank you for choosing ${companyName}!`,
    ].filter((l) => l !== undefined && l !== null);
    return lines.join('\n');
  }, [docType, docNumber, clientName, companyName, itemSummary, totalAmount, dueOrValidDate, phones]);

  useEffect(() => {
    if (!isOpen) return;
    setPhoneInput(clientPhone || '');
    setUseCustom(!clientPhone);
    setMessage(defaultMessage);
    setPdfError('');
  }, [isOpen, clientPhone, defaultMessage]);

  const phoneCheck = normalizeWhatsAppPhone(phoneInput);

  const handleOpenWhatsApp = () => {
    if (!phoneCheck.valid) return;
    const url = `https://wa.me/${phoneCheck.normalized}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setPdfError('');
    try {
      const endpoint = docType === 'quotation' ? `/quotations/${docId}/pdf` : `/invoices/${docId}/pdf`;
      await downloadPdfFile(endpoint, `${docNumber}.pdf`);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Could not download PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Send ${docType === 'quotation' ? 'Quotation' : 'Invoice'} via WhatsApp`}
      description="Uses the client's phone number or any custom number, with automatic Sri Lankan formatting."
      size="md"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
              Recipient WhatsApp Number
            </span>
            {clientPhone && (
              <button
                type="button"
                onClick={() => {
                  if (useCustom) {
                    setPhoneInput(clientPhone);
                    setUseCustom(false);
                  } else {
                    setPhoneInput('');
                    setUseCustom(true);
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
              >
                {useCustom ? (
                  <>
                    <RotateCcw size={12} /> Use client number ({clientPhone})
                  </>
                ) : (
                  'Use custom number'
                )}
              </button>
            )}
          </div>

          <InputField
            aria-label="WhatsApp phone number"
            type="tel"
            icon={<Phone size={16} />}
            placeholder="e.g. 071 250 0068 or +94 77 123 4567"
            value={phoneInput}
            onChange={(e) => {
              setPhoneInput(e.target.value);
              if (clientPhone && e.target.value !== clientPhone) setUseCustom(true);
            }}
            error={phoneInput ? phoneCheck.error : undefined}
            hint={phoneCheck.valid ? `Normalized: wa.me/${phoneCheck.normalized}` : 'Spaces, dashes, and leading 0 are normalized automatically.'}
          />
        </div>

        <TextAreaField
          label="WhatsApp Message"
          rows={7}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        {pdfError && (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <CircleAlert size={15} className="shrink-0" />
            <span>{pdfError}</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200/70 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={downloadingPdf}
            leftIcon={<Download size={15} />}
            onClick={handleDownloadPdf}
          >
            {downloadingPdf ? 'Generating PDF…' : 'Download PDF to Attach'}
          </Button>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <button
              type="button"
              disabled={!phoneCheck.valid}
              onClick={handleOpenWhatsApp}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MessageCircle size={16} aria-hidden />
              Open in WhatsApp
              <ExternalLink size={13} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
