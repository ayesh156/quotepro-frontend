import type { TaxConfig } from './quotation';

export interface CompanyProfile {
  name: string;
  /** Logo URL or data URL. */
  logo: string | null;
  address: string;
  phone: string;
  secondaryPhone?: string;
  whatsappNumber?: string;
  email: string;
  website: string;
  /** Taxpayer Identification Number. */
  tin: string;
  /** VAT registration number. */
  vatRegNo: string;
  businessHours?: string;
  googleMapsEmbedUrl?: string;
}

export interface QuotationDefaults {
  prefix: string;
  validityDays: number;
  defaultWarranty?: string;
  paymentDetails?: string;
  notes: string;
}

export interface AppSettings {
  company: CompanyProfile;
  /** Default taxes for new quotations. Each quotation keeps its own copy. */
  tax: TaxConfig;
  quotation: QuotationDefaults;
}
