import type { Client, DiscountType, QuotationItem, QuotationTotals, TaxConfig } from './quotation';

export type InvoiceStatus = 'paid' | 'unpaid' | 'overdue' | 'cancelled';

export const INVOICE_STATUSES: readonly InvoiceStatus[] = ['paid', 'unpaid', 'overdue', 'cancelled'] as const;

export interface Invoice {
  id: string;
  invoiceNumber: string;
  quotationId: string | null;
  quotationNumber?: string | null;
  clientId: string | null;
  clientName: string;
  client?: Omit<Client, 'id' | 'createdAt'>;
  installationSite?: string;
  items?: QuotationItem[];
  discountType?: DiscountType;
  discountValue?: number;
  tax?: TaxConfig;
  totals?: QuotationTotals;
  amount: number;
  notes?: string;
  paymentDetails?: string;
  paymentMethod?: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  paidAt?: string | null;
}

export interface InvoiceInput {
  quotationId?: string | null;
  clientId: string;
  installationSite?: string;
  issueDate: string;
  dueDate: string;
  items: QuotationItem[];
  discountType: DiscountType;
  discountValue: number;
  tax: TaxConfig;
  notes?: string;
  paymentDetails?: string;
  paymentMethod?: string;
  status?: 'unpaid' | 'paid' | 'cancelled';
}
