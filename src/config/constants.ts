import type { AppSettings } from '../types/settings';

/** localStorage keys. `theme` must match the inline script in index.html. */
export const STORAGE_KEYS = {
  theme: 'quotepro:theme',
  settings: 'quotepro:settings',
  data: 'quotepro:data:v1',
  sidebarCollapsed: 'quotepro:sidebar-collapsed',
  credentials: 'quotepro:admin-credentials',
  session: 'quotepro:session',
  token: 'quotepro:token',
} as const;

/**
 * First-run admin login. You'll be asked to change the password after signing in
 * (Settings → Security). Replace with real accounts once a backend exists.
 */
export const DEFAULT_ADMIN = {
  email: 'admin@quotepro.lk',
  name: 'Admin',
  password: 'Admin@123',
} as const;

/** Official brand constants for LC Security - CCTV & Solutions. */
export const BRAND = {
  name: 'LC Security - CCTV & Solutions',
  headerTitle: 'LC SECURITY - CCTV & SOLUTIONS',
  logo: '/logo.jpg',
  favicon: '/favicon.ico',
  bgImage: '/bg-image.jpg',
  address: 'Seenipella, Mulatiyana, Sri Lanka, 81071',
  phone: '+94 71 250 0068',
  secondaryPhone: '+94 71 240 5168',
  combinedPhone: '+94 71 250 0068 / +94 71 240 5168',
  email: 'chathurangalasantha819@gmail.com',
  businessHours: 'Always open',
} as const;

/** Sri Lankan tax rates in percent. Update here if the law changes. */
export const TAX_RATES = {
  vat: 18,
  sscl: 2.5,
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  company: {
    name: BRAND.name,
    logo: BRAND.logo,
    address: BRAND.address,
    phone: BRAND.phone,
    secondaryPhone: BRAND.secondaryPhone,
    email: BRAND.email,
    website: '',
    tin: '',
    vatRegNo: '',
    businessHours: BRAND.businessHours,
  },
  tax: {
    vatEnabled: true,
    vatRate: TAX_RATES.vat,
    ssclEnabled: true,
    ssclRate: TAX_RATES.sscl,
  },
  quotation: {
    prefix: 'QT',
    validityDays: 14,
    defaultWarranty: '1 Year Comprehensive Warranty',
    paymentDetails:
      'Bank / Cash Payment Accepted\n50% advance payment upon order confirmation; balance 50% upon installation & handover.',
    notes:
      '1. All prices are quoted in Sri Lankan Rupees (LKR).\n' +
      '2. Equipment carries manufacturer warranty against manufacturing defects (physical/lightning damage excluded).\n' +
      '3. Standard installation includes cabling, mounting, and mobile app configuration.\n' +
      '4. This quotation is valid until the date stated above.',
  },
};
