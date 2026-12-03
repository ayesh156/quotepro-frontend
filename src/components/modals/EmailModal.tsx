import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, CircleAlert, Mail, Send } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { InputField } from '../ui/InputField';
import { TextAreaField } from '../ui/TextAreaField';
import { Button } from '../ui/Button';
import { apiFetch, ApiError } from '../../lib/api';

export interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  docType: 'quotation' | 'invoice';
  docId: string;
  docNumber: string;
  defaultTo?: string;
  defaultSubject: string;
  defaultMessage: string;
}

export function EmailModal({
  isOpen,
  onClose,
  docType,
  docId,
  docNumber,
  defaultTo = '',
  defaultSubject,
  defaultMessage,
}: EmailModalProps) {
  const [to, setTo] = useState(defaultTo);
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState(defaultMessage);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTo(defaultTo);
    setCc('');
    setSubject(defaultSubject);
    setMessage(defaultMessage);
    setError('');
    setSent(false);
  }, [isOpen, defaultTo, defaultSubject, defaultMessage]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!to.trim()) {
      setError('Recipient email address is required.');
      return;
    }
    setSending(true);
    setError('');
    try {
      const endpoint = docType === 'quotation' ? `/quotations/${docId}/email` : `/invoices/${docId}/email`;
      await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          to: to.trim(),
          cc: cc.trim() || undefined,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to send email. Check your connection and SMTP settings.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Email ${docType === 'quotation' ? 'Quotation' : 'Invoice'} ${docNumber}`}
      description={`Sends a branded email with ${docNumber}.pdf attached automatically.`}
      size="md"
    >
      {sent ? (
        <div className="space-y-4 py-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <CheckCircle2 size={26} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Email Sent Successfully</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              {docNumber}.pdf was delivered to <span className="font-medium text-slate-700 dark:text-zinc-200">{to}</span>.
            </p>
          </div>
          <Button onClick={onClose}>Done</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          )}

          <InputField
            label="Recipient Email (To)"
            type="email"
            required
            icon={<Mail size={16} />}
            placeholder="client@company.lk"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <InputField
            label="CC (optional)"
            type="email"
            placeholder="accounts@company.lk"
            value={cc}
            onChange={(e) => setCc(e.target.value)}
          />
          <InputField
            label="Subject"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <TextAreaField
            label="Message"
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <div className="flex justify-end gap-3 border-t border-slate-200/70 pt-4 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={sending}>
              Cancel
            </Button>
            <Button type="submit" loading={sending} leftIcon={<Send size={15} />}>
              {sending ? 'Sending PDF…' : 'Send Email'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
