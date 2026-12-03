import { createContext } from 'react';
import type { Client, ClientInput, Quotation, QuotationInput, QuotationStatus } from '../types/quotation';
import type { Invoice, InvoiceInput, InvoiceStatus } from '../types/invoice';

export interface AppData {
  clients: Client[];
  quotations: Quotation[];
  invoices: Invoice[];
}

export interface DataContextValue extends AppData {
  loading: boolean;
  refreshData: () => Promise<void>;

  addClient: (input: ClientInput) => Promise<Client> | Client;
  updateClient: (id: string, input: ClientInput) => Promise<void> | void;
  deleteClient: (id: string) => Promise<void> | void;

  createQuotation: (input: QuotationInput) => Promise<Quotation> | Quotation;
  updateQuotation: (id: string, input: QuotationInput) => Promise<Quotation | undefined> | Quotation | undefined;
  setQuotationStatus: (id: string, status: QuotationStatus) => Promise<void> | void;
  deleteQuotation: (id: string) => Promise<void> | void;

  createInvoice: (input: InvoiceInput) => Promise<Invoice>;
  updateInvoice: (id: string, input: InvoiceInput) => Promise<Invoice | undefined>;
  convertQuotationToInvoice: (quotationId: string, opts?: { dueInDays?: number; amount?: number }) => Promise<Invoice>;
  setInvoiceStatus: (id: string, status: Exclude<InvoiceStatus, 'overdue'>, paymentMethod?: string) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;

  /** Clears local changes and reloads the sample data. */
  resetData: () => void;
}

export const DataContext = createContext<DataContextValue | null>(null);
