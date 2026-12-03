import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DataContext, type AppData, type DataContextValue } from './data-context';
import { STORAGE_KEYS } from '../config/constants';
import { apiFetch, getAuthToken } from '../lib/api';
import { readStorage, writeStorage } from '../lib/storage';
import { createId } from '../lib/id';
import { useAuth } from '../hooks/useAuth';
import { useSettings } from '../hooks/useSettings';
import { MOCK_CLIENTS } from '../features/customers/mockClients';
import { MOCK_QUOTATIONS } from '../features/quotations/mockQuotations';
import { MOCK_INVOICES } from '../features/invoices/mockInvoices';
import { buildQuotation, nextQuoteNumber } from '../features/quotations/quotationUtils';
import { calculateQuotationTotals } from '../utils/calculations';
import { addDays, todayISO } from '../utils/date';
import type { Client, ClientInput, Quotation, QuotationInput, QuotationStatus } from '../types/quotation';
import type { Invoice, InvoiceInput, InvoiceStatus } from '../types/invoice';

const SEED: AppData = { clients: MOCK_CLIENTS, quotations: MOCK_QUOTATIONS, invoices: MOCK_INVOICES };

function expireOldQuotes(data: AppData): AppData {
  const today = todayISO();
  let changed = false;
  const quotations = data.quotations.map((q) => {
    if (q.status === 'pending' && q.validUntil < today) {
      changed = true;
      return { ...q, status: 'expired' as const };
    }
    return q;
  });
  return changed ? { ...data, quotations } : data;
}

function loadData(): AppData {
  const saved = readStorage<AppData | null>(STORAGE_KEYS.data, null);
  const data =
    saved && Array.isArray(saved.clients) && Array.isArray(saved.quotations) && Array.isArray(saved.invoices)
      ? saved
      : SEED;
  return expireOldQuotes(data);
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState<AppData>(loadData);
  const [loading, setLoading] = useState(false);

  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    writeStorage(STORAGE_KEYS.data, data);
  }, [data]);

  const refreshData = useCallback(async () => {
    if (!getAuthToken()) return;
    setLoading(true);
    try {
      const [clients, quotations, invoices] = await Promise.all([
        apiFetch<Client[]>('/clients'),
        apiFetch<Quotation[]>('/quotations'),
        apiFetch<Invoice[]>('/invoices'),
      ]);
      setData({ clients, quotations, invoices });
    } catch {
      // Keep cached data if API is offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void refreshData();
    }
  }, [isAuthenticated, refreshData]);

  const prefix = settings.quotation.prefix || 'QT';

  const addClient = useCallback(async (input: ClientInput): Promise<Client> => {
    if (getAuthToken()) {
      const created = await apiFetch<Client>('/clients', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setData((prev) => ({ ...prev, clients: [created, ...prev.clients] }));
      return created;
    }
    const client: Client = { ...input, id: createId(), createdAt: todayISO() };
    setData((prev) => ({ ...prev, clients: [client, ...prev.clients] }));
    return client;
  }, []);

  const updateClient = useCallback(async (id: string, input: ClientInput) => {
    if (getAuthToken()) {
      const updated = await apiFetch<Client>(`/clients/${id}`, {
        method: 'PUT',
        body: JSON.stringify(input),
      });
      setData((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? updated : c)),
      }));
      return;
    }
    setData((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === id ? { ...c, ...input } : c)),
    }));
  }, []);

  const deleteClient = useCallback(async (id: string) => {
    if (getAuthToken()) {
      await apiFetch<void>(`/clients/${id}`, { method: 'DELETE' });
    }
    setData((prev) => ({ ...prev, clients: prev.clients.filter((c) => c.id !== id) }));
  }, []);

  const createQuotation = useCallback(
    async (input: QuotationInput): Promise<Quotation> => {
      if (getAuthToken()) {
        const created = await apiFetch<Quotation>('/quotations', {
          method: 'POST',
          body: JSON.stringify({
            clientId: input.clientId,
            installationSite: input.installationSite ?? '',
            issueDate: input.issueDate,
            validityDays: input.validityDays,
            items: input.items.map((item) => ({
              description: item.description,
              warranty: item.warranty ?? '1 Year',
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              imageUrl: item.imageUrl || null,
            })),
            discountType: input.discountType,
            discountValue: input.discountValue,
            tax: input.tax,
            notes: input.notes,
            status: input.status === 'pending' ? 'pending' : 'draft',
          }),
        });
        setData((prev) => ({ ...prev, quotations: [created, ...prev.quotations] }));
        return created;
      }

      const now = new Date().toISOString();
      const year = Number(input.issueDate.slice(0, 4)) || new Date().getFullYear();
      const quotation = buildQuotation(input, {
        id: createId(),
        quoteNumber: nextQuoteNumber(dataRef.current.quotations, prefix, year),
        createdAt: now,
        updatedAt: now,
      });
      setData((prev) => ({ ...prev, quotations: [quotation, ...prev.quotations] }));
      return quotation;
    },
    [prefix],
  );

  const updateQuotation = useCallback(async (id: string, input: QuotationInput): Promise<Quotation | undefined> => {
    if (getAuthToken()) {
      const updated = await apiFetch<Quotation>(`/quotations/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          clientId: input.clientId,
          installationSite: input.installationSite ?? '',
          issueDate: input.issueDate,
          validityDays: input.validityDays,
          items: input.items.map((item) => ({
            description: item.description,
            warranty: item.warranty ?? '1 Year',
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            imageUrl: item.imageUrl || null,
          })),
          discountType: input.discountType,
          discountValue: input.discountValue,
          tax: input.tax,
          notes: input.notes,
          status: input.status,
        }),
      });
      setData((prev) => ({
        ...prev,
        quotations: prev.quotations.map((q) => (q.id === id ? updated : q)),
      }));
      return updated;
    }

    const existing = dataRef.current.quotations.find((q) => q.id === id);
    if (!existing) return undefined;
    const updated: Quotation = buildQuotation(input, {
      id,
      quoteNumber: existing.quoteNumber,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    });
    setData((prev) => ({
      ...prev,
      quotations: prev.quotations.map((q) => (q.id === id ? updated : q)),
    }));
    return updated;
  }, []);

  const setQuotationStatus = useCallback(async (id: string, status: QuotationStatus) => {
    if (getAuthToken()) {
      const updated = await apiFetch<Quotation>(`/quotations/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setData((prev) => ({
        ...prev,
        quotations: prev.quotations.map((q) => (q.id === id ? updated : q)),
      }));
      return;
    }
    setData((prev) => ({
      ...prev,
      quotations: prev.quotations.map((q) =>
        q.id === id ? { ...q, status, updatedAt: new Date().toISOString() } : q,
      ),
    }));
  }, []);

  const deleteQuotation = useCallback(async (id: string) => {
    if (getAuthToken()) {
      await apiFetch<void>(`/quotations/${id}`, { method: 'DELETE' });
    }
    setData((prev) => ({ ...prev, quotations: prev.quotations.filter((q) => q.id !== id) }));
  }, []);

  const createInvoice = useCallback(async (input: InvoiceInput): Promise<Invoice> => {
    if (getAuthToken()) {
      const created = await apiFetch<Invoice>('/invoices', {
        method: 'POST',
        body: JSON.stringify({
          ...input,
          items: input.items.map((item) => ({
            description: item.description,
            warranty: item.warranty ?? '1 Year',
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            imageUrl: item.imageUrl || null,
          })),
        }),
      });
      setData((prev) => ({ ...prev, invoices: [created, ...prev.invoices] }));
      return created;
    }

    const client = dataRef.current.clients.find((c) => c.id === input.clientId);
    const totals = calculateQuotationTotals(input.items, { type: input.discountType, value: input.discountValue }, input.tax);
    const year = Number(input.issueDate.slice(0, 4)) || new Date().getFullYear();
    const seq = dataRef.current.invoices.length + 1;
    const inv: Invoice = {
      id: createId(),
      invoiceNumber: `INV-${year}-${String(seq).padStart(4, '0')}`,
      quotationId: input.quotationId ?? null,
      clientId: input.clientId,
      clientName: client?.companyName ?? 'Client',
      client: client
        ? {
            companyName: client.companyName,
            contactName: client.contactName,
            email: client.email,
            phone: client.phone,
            address: client.address,
            city: client.city,
            taxId: client.taxId,
          }
        : undefined,
      installationSite: input.installationSite,
      items: input.items,
      discountType: input.discountType,
      discountValue: input.discountValue,
      tax: input.tax,
      totals,
      amount: totals.grandTotal,
      notes: input.notes,
      paymentDetails: input.paymentDetails,
      paymentMethod: input.paymentMethod,
      status: input.status ?? 'unpaid',
      issueDate: input.issueDate,
      dueDate: input.dueDate,
      paidAt: input.status === 'paid' ? new Date().toISOString() : null,
    };
    setData((prev) => ({ ...prev, invoices: [inv, ...prev.invoices] }));
    return inv;
  }, []);

  const updateInvoice = useCallback(async (id: string, input: InvoiceInput): Promise<Invoice | undefined> => {
    if (getAuthToken()) {
      const updated = await apiFetch<Invoice>(`/invoices/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...input,
          items: input.items.map((item) => ({
            description: item.description,
            warranty: item.warranty ?? '1 Year',
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            imageUrl: item.imageUrl || null,
          })),
        }),
      });
      setData((prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) => (i.id === id ? updated : i)),
      }));
      return updated;
    }
    const existing = dataRef.current.invoices.find((i) => i.id === id);
    if (!existing) return undefined;
    const totals = calculateQuotationTotals(input.items, { type: input.discountType, value: input.discountValue }, input.tax);
    const updated: Invoice = {
      ...existing,
      ...input,
      quotationId: input.quotationId ?? existing.quotationId,
      totals,
      amount: totals.grandTotal,
    };
    setData((prev) => ({ ...prev, invoices: prev.invoices.map((i) => (i.id === id ? updated : i)) }));
    return updated;
  }, []);

  const convertQuotationToInvoice = useCallback(
    async (quotationId: string, opts: { dueInDays?: number; amount?: number } = {}): Promise<Invoice> => {
      if (getAuthToken()) {
        const created = await apiFetch<Invoice>(`/quotations/${quotationId}/invoices`, {
          method: 'POST',
          body: JSON.stringify({ dueInDays: opts.dueInDays ?? 14, ...(opts.amount ? { amount: opts.amount } : {}) }),
        });
        setData((prev) => ({
          ...prev,
          invoices: [created, ...prev.invoices],
          quotations: prev.quotations.map((q) => (q.id === quotationId ? { ...q, status: 'approved' } : q)),
        }));
        return created;
      }

      const quote = dataRef.current.quotations.find((q) => q.id === quotationId);
      if (!quote) throw new Error('Quotation not found');
      const today = todayISO();
      return createInvoice({
        quotationId: quote.id,
        clientId: quote.clientId,
        installationSite: quote.installationSite,
        issueDate: today,
        dueDate: addDays(today, opts.dueInDays ?? 14),
        items: quote.items,
        discountType: quote.discountType,
        discountValue: quote.discountValue,
        tax: quote.tax,
        notes: quote.notes,
        paymentDetails: settings.quotation.paymentDetails,
        status: 'unpaid',
      });
    },
    [createInvoice, settings.quotation.paymentDetails],
  );

  const setInvoiceStatus = useCallback(
    async (id: string, status: Exclude<InvoiceStatus, 'overdue'>, paymentMethod?: string) => {
      if (getAuthToken()) {
        const updated = await apiFetch<Invoice>(`/invoices/${id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status, ...(paymentMethod !== undefined ? { paymentMethod } : {}) }),
        });
        setData((prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) => (i.id === id ? updated : i)),
        }));
        return;
      }
      setData((prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) =>
          i.id === id
            ? {
                ...i,
                status,
                ...(paymentMethod !== undefined ? { paymentMethod } : {}),
                paidAt: status === 'paid' ? new Date().toISOString() : null,
              }
            : i,
        ),
      }));
    },
    [],
  );

  const deleteInvoice = useCallback(async (id: string) => {
    if (getAuthToken()) {
      await apiFetch<void>(`/invoices/${id}`, { method: 'DELETE' });
    }
    setData((prev) => ({ ...prev, invoices: prev.invoices.filter((i) => i.id !== id) }));
  }, []);

  const resetData = useCallback(() => setData(expireOldQuotes(SEED)), []);

  const value = useMemo<DataContextValue>(
    () => ({
      ...data,
      loading,
      refreshData,
      addClient,
      updateClient,
      deleteClient,
      createQuotation,
      updateQuotation,
      setQuotationStatus,
      deleteQuotation,
      createInvoice,
      updateInvoice,
      convertQuotationToInvoice,
      setInvoiceStatus,
      deleteInvoice,
      resetData,
    }),
    [
      data,
      loading,
      refreshData,
      addClient,
      updateClient,
      deleteClient,
      createQuotation,
      updateQuotation,
      setQuotationStatus,
      deleteQuotation,
      createInvoice,
      updateInvoice,
      convertQuotationToInvoice,
      setInvoiceStatus,
      deleteInvoice,
      resetData,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
