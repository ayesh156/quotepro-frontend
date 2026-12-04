import { ApiError } from '../lib/api';
import { calculateQuotationTotals } from '../utils/calculations';
import { addDays, todayISO } from '../utils/date';
import { createId } from '../lib/id';
import { createDemoSeedData, DEMO_SCHEMA_VERSION, type DemoDatabase } from './seedData';
import type { Client, ClientInput, Quotation, QuotationInput, QuotationStatus } from '../types/quotation';
import type { Invoice, InvoiceInput, InvoiceStatus } from '../types/invoice';
import type { Product, ProductInput, PublicBranding } from '../types/product';
import type { AppSettings } from '../types/settings';

export const DEMO_STORAGE_KEY = 'nebula_demo_quote_pro_v1';
export const DEMO_ROLE_STORAGE_KEY = 'nebula_demo_role_v1';

export type DemoRole = 'admin' | 'staff';

/** Returns the active demo role (`admin` or `staff`), defaulting to `admin`. */
export function getDemoRole(): DemoRole {
  try {
    const raw = localStorage.getItem(DEMO_ROLE_STORAGE_KEY);
    return raw === 'staff' ? 'staff' : 'admin';
  } catch {
    return 'admin';
  }
}

/** Switches the active demo role (`admin` or `staff`) and notifies listeners. */
export function setDemoRole(role: DemoRole): void {
  try {
    localStorage.setItem(DEMO_ROLE_STORAGE_KEY, role);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event('quotepro:demo-role-changed'));
}

function readDb(): DemoDatabase {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDatabase;
      if (parsed && parsed.schemaVersion === DEMO_SCHEMA_VERSION && Array.isArray(parsed.products)) {
        return parsed;
      }
    }
  } catch {
    // corrupt storage falls through to re-seed
  }
  const seeded = createDemoSeedData();
  writeDb(seeded);
  return seeded;
}

function writeDb(db: DemoDatabase): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

/** Resets the entire localStorage demo database back to fresh seed data. */
export function resetDemoStore(): DemoDatabase {
  const seeded = createDemoSeedData();
  writeDb(seeded);
  return seeded;
}

/** Auto-expires pending quotations whose `validUntil` date has passed. */
function expireOverdueQuotations(db: DemoDatabase): boolean {
  const today = todayISO();
  let changed = false;
  db.quotations = db.quotations.map((q) => {
    if (q.status === 'pending' && q.validUntil < today) {
      changed = true;
      return { ...q, status: 'expired' as const };
    }
    return q;
  });
  return changed;
}

/** Computes dynamic `overdue` status for unpaid invoices past their due date. */
function hydrateInvoice(inv: Invoice, today: string): Invoice {
  if (inv.status === 'unpaid' && inv.dueDate < today) {
    return { ...inv, status: 'overdue' };
  }
  return inv;
}

/** Generates sequential `QT-YYYY-NNNN` or `INV-YYYY-NNNN` document numbers. */
function nextDocNumber(existing: string[], prefix: string, year: number): string {
  const regex = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-${year}-(\\d+)$`);
  let max = 0;
  for (const num of existing) {
    const match = num.match(regex);
    if (match) {
      const seq = Number(match[1]);
      if (seq > max) max = seq;
    }
  }
  return `${prefix}-${year}-${String(max + 1).padStart(4, '0')}`;
}

/** Generates a URL-safe unique slug for a product. */
function createUniqueSlug(name: string, existingSlugs: Set<string>, excludeSlug?: string): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'product';
  let candidate = base;
  let counter = 2;
  while (existingSlugs.has(candidate) && candidate !== excludeSlug) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

/** Applies backward-compatible `?page=&limit=` pagination matching backend `pagination.ts`. */
function paginateList<T>(items: T[], params: URLSearchParams, defaultLimit: number) {
  const hasPage = params.has('page');
  const hasLimit = params.has('limit');
  if (!hasPage && !hasLimit) {
    return items;
  }
  const page = Math.max(1, Number(params.get('page')) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.get('limit')) || defaultLimit));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    data: items.slice(start, start + limit),
    pagination: { total, page, limit, totalPages },
  };
}

function parseJsonBody<T>(init: RequestInit): T {
  if (!init.body || typeof init.body !== 'string') return {} as T;
  try {
    return JSON.parse(init.body) as T;
  } catch {
    throw new ApiError(400, 'Invalid JSON payload');
  }
}

/**
 * Client-side Mock API Engine for QuotePro Demo Mode.
 * Intercepts all `apiFetch` calls when `VITE_DEMO_MODE=true` and persists
 * state in `localStorage` under `nebula_demo_quote_pro_v1`.
 */
export async function handleDemoApiRequest<T>(rawPath: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || 'GET').toUpperCase();
  const normalized = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const [pathnameRaw, queryString = ''] = normalized.split('?');
  const path = pathnameRaw.replace(/^\/api(?=\/|$)/, '') || '/';
  const params = new URLSearchParams(queryString);

  const db = readDb();
  const today = todayISO();

  // 1. Health & Public Branding
  if (method === 'GET' && path === '/health') {
    return { status: 'ok', mode: 'demo', timestamp: new Date().toISOString() } as T;
  }

  if (method === 'GET' && path === '/settings/branding') {
    const c = db.settings.company;
    const branding: PublicBranding = {
      name: c.name,
      logo: c.logo,
      address: c.address,
      phone: c.phone,
      secondaryPhone: c.secondaryPhone,
      whatsappNumber: c.whatsappNumber,
      email: c.email,
      businessHours: c.businessHours,
      googleMapsEmbedUrl: c.googleMapsEmbedUrl,
    };
    return branding as T;
  }

  // 2. Public Storefront
  if (method === 'GET' && path === '/store/filters') {
    const active = db.products.filter((p) => p.isActive);
    const categories = Array.from(new Set(active.map((p) => p.category).filter(Boolean))).sort();
    const brands = Array.from(new Set(active.map((p) => p.brand).filter(Boolean))).sort();
    return { categories, brands } as T;
  }

  if (method === 'GET' && path === '/store/products') {
    const search = (params.get('search') || '').trim().toLowerCase();
    const category = params.get('category');
    const brand = params.get('brand');
    const featured = params.get('featured');
    const sort = params.get('sort') || 'featured';

    let list = db.products.filter((p) => p.isActive);
    if (category && category !== 'all') list = list.filter((p) => p.category === category);
    if (brand && brand !== 'all') list = list.filter((p) => p.brand === brand);
    if (featured === 'true') list = list.filter((p) => p.isFeatured);
    if (search) {
      list = list.filter((p) =>
        [p.name, p.sku, p.category, p.brand, p.shortDescription].some((f) => f.toLowerCase().includes(search)),
      );
    }

    list = [...list].sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price;
      if (sort === 'price-desc') return b.price - a.price;
      if (sort === 'newest') return b.createdAt.localeCompare(a.createdAt);
      return Number(b.isFeatured) - Number(a.isFeatured) || b.createdAt.localeCompare(a.createdAt);
    });

    return paginateList(list, params, 12) as T;
  }

  const storeDetailMatch = path.match(/^\/store\/products\/([^/]+)$/);
  if (method === 'GET' && storeDetailMatch) {
    const key = decodeURIComponent(storeDetailMatch[1]);
    const found = db.products.find((p) => p.isActive && (p.id === key || p.slug === key));
    if (!found) throw new ApiError(404, 'Product not found');
    return found as T;
  }

  // 3. Auth
  if (method === 'POST' && path === '/auth/login') {
    const body = parseJsonBody<{ email?: string; password?: string }>(init);
    const email = (body.email || '').trim().toLowerCase();
    const role = getDemoRole();
    if (!email || !body.password) {
      throw new ApiError(401, 'Email and password are required');
    }
    return {
      token: 'demo-jwt-token',
      user: {
        id: 'demo-admin',
        email: email || 'admin@quotepro.lk',
        name: role === 'admin' ? 'Demo Admin' : 'Demo Staff',
        role,
        mustChangePassword: false,
      },
    } as T;
  }

  if (method === 'GET' && path === '/auth/me') {
    const role = getDemoRole();
    return {
      user: {
        id: 'demo-admin',
        email: 'admin@quotepro.lk',
        name: role === 'admin' ? 'Demo Admin' : 'Demo Staff',
        role,
        mustChangePassword: false,
      },
    } as T;
  }

  if (method === 'POST' && path === '/auth/change-password') {
    const role = getDemoRole();
    return {
      user: {
        id: 'demo-admin',
        email: 'admin@quotepro.lk',
        name: role === 'admin' ? 'Demo Admin' : 'Demo Staff',
        role,
        mustChangePassword: false,
      },
    } as T;
  }

  // 4. Dashboard Summary
  if (method === 'GET' && path === '/dashboard/summary') {
    if (expireOverdueQuotations(db)) writeDb(db);
    const statuses: QuotationStatus[] = ['draft', 'pending', 'approved', 'rejected', 'expired'];
    const pipeline = statuses.map((status) => {
      const rows = db.quotations.filter((q) => q.status === status);
      return {
        status,
        count: rows.length,
        value: rows.reduce((s, q) => s + q.totals.grandTotal, 0),
      };
    });
    const get = (s: QuotationStatus) => pipeline.find((p) => p.status === s)!;
    const hydrated = db.invoices.map((i) => hydrateInvoice(i, today));
    const paidSum = hydrated.filter((i) => i.status === 'paid').reduce((s, i) => s + i.amount, 0);
    const unpaidSum = hydrated.filter((i) => i.status === 'unpaid').reduce((s, i) => s + i.amount, 0);
    const overdueRows = hydrated.filter((i) => i.status === 'overdue');

    return {
      revenue: get('approved').value,
      approvedCount: get('approved').count,
      activeCount: get('draft').count + get('pending').count,
      activeValue: get('draft').value + get('pending').value,
      pendingCount: get('pending').count,
      pendingValue: get('pending').value,
      totalClients: db.clients.length,
      pipeline,
      invoices: {
        paid: paidSum,
        unpaid: unpaidSum,
        overdue: overdueRows.reduce((s, i) => s + i.amount, 0),
        overdueCount: overdueRows.length,
      },
    } as T;
  }

  // 5. Settings
  if (method === 'GET' && path === '/settings') {
    return db.settings as T;
  }

  if ((method === 'PUT' || method === 'PATCH') && path === '/settings') {
    if (getDemoRole() !== 'admin') {
      throw new ApiError(403, 'Admin role required to modify system settings. Switch to Admin in the demo banner.');
    }
    const patch = parseJsonBody<Partial<AppSettings>>(init);
    db.settings = {
      company: patch.company ? { ...db.settings.company, ...patch.company } : db.settings.company,
      tax: patch.tax ? { ...db.settings.tax, ...patch.tax } : db.settings.tax,
      quotation: patch.quotation ? { ...db.settings.quotation, ...patch.quotation } : db.settings.quotation,
    };
    writeDb(db);
    return db.settings as T;
  }

  // 6. Clients CRUD
  if (method === 'GET' && path === '/clients') {
    return paginateList(db.clients, params, 25) as T;
  }

  if (method === 'POST' && path === '/clients') {
    const input = parseJsonBody<ClientInput>(init);
    const created: Client = { ...input, id: createId(), createdAt: today };
    db.clients = [created, ...db.clients];
    writeDb(db);
    return created as T;
  }

  const clientMatch = path.match(/^\/clients\/([^/]+)$/);
  if (clientMatch) {
    const id = decodeURIComponent(clientMatch[1]);
    if (method === 'GET') {
      const found = db.clients.find((c) => c.id === id);
      if (!found) throw new ApiError(404, 'Client not found');
      return found as T;
    }
    if (method === 'PUT' || method === 'PATCH') {
      const input = parseJsonBody<Partial<ClientInput>>(init);
      const idx = db.clients.findIndex((c) => c.id === id);
      if (idx === -1) throw new ApiError(404, 'Client not found');
      db.clients[idx] = { ...db.clients[idx], ...input };
      writeDb(db);
      return db.clients[idx] as T;
    }
    if (method === 'DELETE') {
      db.clients = db.clients.filter((c) => c.id !== id);
      writeDb(db);
      return undefined as T;
    }
  }

  // 7. Products CRUD (Admin)
  if (method === 'GET' && path === '/products') {
    return paginateList(db.products, params, 25) as T;
  }

  if (method === 'POST' && path === '/products') {
    const input = parseJsonBody<ProductInput>(init);
    const slugs = new Set(db.products.map((p) => p.slug));
    const slug = createUniqueSlug(input.slug || input.name, slugs);
    const now = new Date().toISOString();
    const created: Product = {
      ...input,
      id: createId(),
      slug,
      createdAt: today,
      updatedAt: now,
    };
    db.products = [created, ...db.products];
    writeDb(db);
    return created as T;
  }

  const productMatch = path.match(/^\/products\/([^/]+)$/);
  if (productMatch) {
    const id = decodeURIComponent(productMatch[1]);
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) throw new ApiError(404, 'Product not found');

    if (method === 'PUT' || method === 'PATCH') {
      const input = parseJsonBody<Partial<ProductInput>>(init);
      const slugs = new Set(db.products.map((p) => p.slug));
      const slug = input.slug || input.name ? createUniqueSlug(input.slug || input.name || '', slugs, db.products[idx].slug) : db.products[idx].slug;
      db.products[idx] = {
        ...db.products[idx],
        ...input,
        slug,
        updatedAt: new Date().toISOString(),
      };
      writeDb(db);
      return db.products[idx] as T;
    }

    if (method === 'DELETE') {
      // Soft-delete matching backend behavior
      db.products[idx] = { ...db.products[idx], isActive: false, updatedAt: new Date().toISOString() };
      writeDb(db);
      return undefined as T;
    }
  }

  // 8. Quotations CRUD
  if (method === 'GET' && path === '/quotations') {
    if (expireOverdueQuotations(db)) writeDb(db);
    return paginateList(db.quotations, params, 25) as T;
  }

  if (method === 'POST' && path === '/quotations') {
    const body = parseJsonBody<QuotationInput>(init);
    const client = db.clients.find((c) => c.id === body.clientId);
    if (!client) throw new ApiError(404, 'Client not found');

    const issueDate = body.issueDate || today;
    const validityDays = body.validityDays || db.settings.quotation.validityDays || 14;
    const year = Number(issueDate.slice(0, 4)) || new Date().getFullYear();
    const prefix = db.settings.quotation.prefix || 'QT';
    const quoteNumber = nextDocNumber(
      db.quotations.map((q) => q.quoteNumber),
      prefix,
      year,
    );
    const items = (body.items || []).map((item) => ({
      ...item,
      id: item.id || createId(),
    }));
    const totals = calculateQuotationTotals(
      items,
      { type: body.discountType || 'percentage', value: Number(body.discountValue) || 0 },
      body.tax || db.settings.tax,
    );
    const now = new Date().toISOString();
    const created: Quotation = {
      id: createId(),
      quoteNumber,
      status: body.status === 'pending' ? 'pending' : 'draft',
      clientId: client.id,
      client: {
        companyName: client.companyName,
        contactName: client.contactName,
        email: client.email,
        phone: client.phone,
        address: client.address,
        city: client.city,
        taxId: client.taxId,
      },
      installationSite: body.installationSite || '',
      issueDate,
      validUntil: addDays(issueDate, validityDays),
      validityDays,
      items,
      discountType: body.discountType || 'percentage',
      discountValue: Number(body.discountValue) || 0,
      tax: body.tax || db.settings.tax,
      totals,
      notes: body.notes ?? db.settings.quotation.notes,
      createdAt: now,
      updatedAt: now,
    };
    db.quotations = [created, ...db.quotations];
    writeDb(db);
    return created as T;
  }

  const quoteEmailMatch = path.match(/^\/quotations\/([^/]+)\/email$/);
  if (method === 'POST' && quoteEmailMatch) {
    return { ok: true, messageId: `demo-qt-${Date.now()}` } as T;
  }

  const quoteToInvoiceMatch = path.match(/^\/quotations\/([^/]+)\/invoices$/);
  if (method === 'POST' && quoteToInvoiceMatch) {
    const id = decodeURIComponent(quoteToInvoiceMatch[1]);
    const qIdx = db.quotations.findIndex((q) => q.id === id);
    if (qIdx === -1) throw new ApiError(404, 'Quotation not found');
    const quote = db.quotations[qIdx];
    const body = parseJsonBody<{ dueInDays?: number; amount?: number }>(init);
    const dueInDays = body.dueInDays ?? 14;
    const year = Number(today.slice(0, 4)) || new Date().getFullYear();
    const invoiceNumber = nextDocNumber(
      db.invoices.map((i) => i.invoiceNumber),
      'INV',
      year,
    );

    if (quote.status === 'draft' || quote.status === 'pending') {
      db.quotations[qIdx] = { ...quote, status: 'approved', updatedAt: new Date().toISOString() };
    }

    const created: Invoice = {
      id: createId(),
      invoiceNumber,
      quotationId: quote.id,
      quotationNumber: quote.quoteNumber,
      clientId: quote.clientId,
      clientName: quote.client.companyName,
      client: { ...quote.client },
      installationSite: quote.installationSite,
      items: quote.items.map((item) => ({ ...item })),
      discountType: quote.discountType,
      discountValue: quote.discountValue,
      tax: { ...quote.tax },
      totals: { ...quote.totals },
      amount: body.amount ?? quote.totals.grandTotal,
      notes: quote.notes,
      paymentDetails: db.settings.quotation.paymentDetails,
      status: 'unpaid',
      issueDate: today,
      dueDate: addDays(today, dueInDays),
      paidAt: null,
    };
    db.invoices = [created, ...db.invoices];
    writeDb(db);
    return created as T;
  }

  const quoteStatusMatch = path.match(/^\/quotations\/([^/]+)\/status$/);
  if (method === 'PATCH' && quoteStatusMatch) {
    const id = decodeURIComponent(quoteStatusMatch[1]);
    const idx = db.quotations.findIndex((q) => q.id === id);
    if (idx === -1) throw new ApiError(404, 'Quotation not found');
    const { status } = parseJsonBody<{ status: QuotationStatus }>(init);
    db.quotations[idx] = { ...db.quotations[idx], status, updatedAt: new Date().toISOString() };
    writeDb(db);
    return db.quotations[idx] as T;
  }

  const quoteMatch = path.match(/^\/quotations\/([^/]+)$/);
  if (quoteMatch) {
    const id = decodeURIComponent(quoteMatch[1]);
    const idx = db.quotations.findIndex((q) => q.id === id);
    if (idx === -1) throw new ApiError(404, 'Quotation not found');

    if (method === 'GET') return db.quotations[idx] as T;

    if (method === 'PUT' || method === 'PATCH') {
      const body = parseJsonBody<QuotationInput>(init);
      const client = db.clients.find((c) => c.id === body.clientId) ?? db.quotations[idx];
      const existing = db.quotations[idx];
      const issueDate = body.issueDate || existing.issueDate;
      const validityDays = body.validityDays || existing.validityDays;
      const items = (body.items || existing.items).map((item) => ({
        ...item,
        id: item.id || createId(),
      }));
      const totals = calculateQuotationTotals(
        items,
        { type: body.discountType || existing.discountType, value: Number(body.discountValue ?? existing.discountValue) },
        body.tax || existing.tax,
      );
      db.quotations[idx] = {
        ...existing,
        clientId: body.clientId || existing.clientId,
        client: 'companyName' in client ? {
          companyName: client.companyName,
          contactName: client.contactName,
          email: client.email,
          phone: client.phone,
          address: client.address,
          city: client.city,
          taxId: client.taxId,
        } : existing.client,
        installationSite: body.installationSite ?? existing.installationSite,
        issueDate,
        validityDays,
        validUntil: addDays(issueDate, validityDays),
        items,
        discountType: body.discountType || existing.discountType,
        discountValue: Number(body.discountValue ?? existing.discountValue),
        tax: body.tax || existing.tax,
        totals,
        notes: body.notes ?? existing.notes,
        status: body.status || existing.status,
        updatedAt: new Date().toISOString(),
      };
      writeDb(db);
      return db.quotations[idx] as T;
    }

    if (method === 'DELETE') {
      db.quotations = db.quotations.filter((q) => q.id !== id);
      writeDb(db);
      return undefined as T;
    }
  }

  // 9. Invoices CRUD
  if (method === 'GET' && path === '/invoices') {
    const statusFilter = params.get('status');
    let list = db.invoices.map((i) => hydrateInvoice(i, today));
    if (statusFilter && statusFilter !== 'all') {
      list = list.filter((i) => i.status === statusFilter);
    }
    return paginateList(list, params, 25) as T;
  }

  if (method === 'POST' && path === '/invoices') {
    const body = parseJsonBody<InvoiceInput>(init);
    const client = db.clients.find((c) => c.id === body.clientId);
    if (!client) throw new ApiError(404, 'Client not found');

    const issueDate = body.issueDate || today;
    const year = Number(issueDate.slice(0, 4)) || new Date().getFullYear();
    const invoiceNumber = nextDocNumber(
      db.invoices.map((i) => i.invoiceNumber),
      'INV',
      year,
    );
    const items = (body.items || []).map((item) => ({
      ...item,
      id: item.id || createId(),
    }));
    const totals = calculateQuotationTotals(
      items,
      { type: body.discountType || 'percentage', value: Number(body.discountValue) || 0 },
      body.tax || db.settings.tax,
    );
    const created: Invoice = {
      id: createId(),
      invoiceNumber,
      quotationId: body.quotationId ?? null,
      clientId: client.id,
      clientName: client.companyName,
      client: {
        companyName: client.companyName,
        contactName: client.contactName,
        email: client.email,
        phone: client.phone,
        address: client.address,
        city: client.city,
        taxId: client.taxId,
      },
      installationSite: body.installationSite || '',
      items,
      discountType: body.discountType || 'percentage',
      discountValue: Number(body.discountValue) || 0,
      tax: body.tax || db.settings.tax,
      totals,
      amount: totals.grandTotal,
      notes: body.notes ?? db.settings.quotation.notes,
      paymentDetails: body.paymentDetails ?? db.settings.quotation.paymentDetails,
      paymentMethod: body.paymentMethod,
      status: body.status ?? 'unpaid',
      issueDate,
      dueDate: body.dueDate || addDays(issueDate, 14),
      paidAt: body.status === 'paid' ? new Date().toISOString() : null,
    };
    db.invoices = [created, ...db.invoices];
    writeDb(db);
    return hydrateInvoice(created, today) as T;
  }

  const invEmailMatch = path.match(/^\/invoices\/([^/]+)\/email$/);
  if (method === 'POST' && invEmailMatch) {
    return { ok: true, messageId: `demo-inv-${Date.now()}` } as T;
  }

  const invStatusMatch = path.match(/^\/invoices\/([^/]+)\/status$/);
  if (method === 'PATCH' && invStatusMatch) {
    const id = decodeURIComponent(invStatusMatch[1]);
    const idx = db.invoices.findIndex((i) => i.id === id);
    if (idx === -1) throw new ApiError(404, 'Invoice not found');
    const body = parseJsonBody<{ status: Exclude<InvoiceStatus, 'overdue'>; paymentMethod?: string }>(init);
    db.invoices[idx] = {
      ...db.invoices[idx],
      status: body.status,
      ...(body.paymentMethod !== undefined ? { paymentMethod: body.paymentMethod } : {}),
      paidAt: body.status === 'paid' ? new Date().toISOString() : null,
    };
    writeDb(db);
    return hydrateInvoice(db.invoices[idx], today) as T;
  }

  const invMatch = path.match(/^\/invoices\/([^/]+)$/);
  if (invMatch) {
    const id = decodeURIComponent(invMatch[1]);
    const idx = db.invoices.findIndex((i) => i.id === id);
    if (idx === -1) throw new ApiError(404, 'Invoice not found');

    if (method === 'GET') return hydrateInvoice(db.invoices[idx], today) as T;

    if (method === 'PUT' || method === 'PATCH') {
      const body = parseJsonBody<InvoiceInput>(init);
      const existing = db.invoices[idx];
      const items = (body.items || existing.items || []).map((item) => ({
        ...item,
        id: item.id || createId(),
      }));
      const totals = calculateQuotationTotals(
        items,
        { type: body.discountType || existing.discountType || 'percentage', value: Number(body.discountValue ?? existing.discountValue ?? 0) },
        body.tax || existing.tax || db.settings.tax,
      );
      db.invoices[idx] = {
        ...existing,
        ...body,
        items,
        totals,
        amount: totals.grandTotal,
      };
      writeDb(db);
      return hydrateInvoice(db.invoices[idx], today) as T;
    }

    if (method === 'DELETE') {
      if (db.invoices[idx].status === 'paid') {
        throw new ApiError(409, 'Paid invoices cannot be deleted.');
      }
      db.invoices = db.invoices.filter((i) => i.id !== id);
      writeDb(db);
      return undefined as T;
    }
  }

  console.warn('[DEMO MOCK UNMATCHED]', method, path);
  throw new ApiError(404, `Demo mock route not implemented: ${method} ${path}`);
}
