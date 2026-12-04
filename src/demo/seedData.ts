import { BRAND, TAX_RATES } from '../config/constants';
import { calculateQuotationTotals } from '../utils/calculations';
import { addDays, todayISO } from '../utils/date';
import type { Client, Quotation, QuotationItem, QuotationStatus, TaxConfig } from '../types/quotation';
import type { Invoice, InvoiceStatus } from '../types/invoice';
import type { Product } from '../types/product';
import type { AppSettings } from '../types/settings';

export const DEMO_SCHEMA_VERSION = 1;

export interface DemoDatabase {
  schemaVersion: number;
  settings: AppSettings;
  products: Product[];
  clients: Client[];
  quotations: Quotation[];
  invoices: Invoice[];
}

/**
 * Generates a crisp inline SVG product illustration data-URI so demo catalog
 * items always render cleanly under any subpath without external image requests.
 */
function makeProductSvg(label: string, accentHex: string, iconType: 'kit' | 'solar' | 'ptz' | 'dome' | 'hdd'): string {
  const glyph =
    iconType === 'solar'
      ? '<rect x="18" y="14" width="28" height="14" rx="2" fill="#1E3A8A" stroke="#93C5FD" stroke-width="1.8"/><path d="M18 21H46M27 14V28M37 14V28" stroke="#93C5FD" stroke-width="1.2"/><circle cx="32" cy="40" r="9" fill="#0B1E38" stroke="#FFFFFF" stroke-width="2"/><circle cx="32" cy="40" r="3.5" fill="' +
        accentHex +
        '"/>'
      : iconType === 'ptz'
        ? '<path d="M22 16H42V22L36 28H28L22 22V16Z" fill="#1E3A8A" stroke="#93C5FD" stroke-width="1.8"/><circle cx="32" cy="39" r="11" fill="#0B1E38" stroke="#FFFFFF" stroke-width="2"/><circle cx="32" cy="39" r="4.5" fill="' +
          accentHex +
          '"/>'
        : iconType === 'hdd'
          ? '<rect x="16" y="14" width="32" height="36" rx="4" fill="#1E293B" stroke="#94A3B8" stroke-width="2"/><circle cx="32" cy="30" r="9" fill="#0F172A" stroke="#60A5FA" stroke-width="1.8"/><circle cx="32" cy="30" r="2.5" fill="' +
            accentHex +
            '"/><rect x="22" y="43" width="20" height="3" rx="1.5" fill="#64748B"/>'
          : iconType === 'kit'
            ? '<rect x="12" y="34" width="40" height="14" rx="3" fill="#0B1E38" stroke="#60A5FA" stroke-width="1.8"/><circle cx="20" cy="41" r="2" fill="#22C55E"/><circle cx="27" cy="41" r="2" fill="' +
              accentHex +
              '"/><circle cx="22" cy="21" r="7" fill="#1E3A8A" stroke="#FFFFFF" stroke-width="1.8"/><circle cx="42" cy="21" r="7" fill="#1E3A8A" stroke="#FFFFFF" stroke-width="1.8"/>'
            : '<circle cx="32" cy="32" r="14" fill="#0B1E38" stroke="#FFFFFF" stroke-width="2.2"/><circle cx="32" cy="32" r="6" fill="#1E3A8A" stroke="#60A5FA" stroke-width="1.5"/><circle cx="32" cy="32" r="2.5" fill="' +
              accentHex +
              '"/>';

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">` +
    `<rect width="64" height="64" rx="12" fill="#F1F5F9"/>` +
    `<rect x="2" y="2" width="60" height="60" rx="10" fill="#0F294A" fill-opacity="0.06"/>` +
    glyph +
    `<text x="32" y="59" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="6.5" font-weight="700" fill="#0F294A">${label}</text>` +
    `</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Builds fresh, relative-dated demo seed data for Sentinel Vision (QuotePro Live Demo).
 * Called on first load and when the user clicks "Reset Demo Data".
 */
export function createDemoSeedData(): DemoDatabase {
  const today = todayISO();
  const year = Number(today.slice(0, 4)) || new Date().getFullYear();
  const nowIso = new Date().toISOString();

  const defaultTax: TaxConfig = {
    vatEnabled: true,
    vatRate: TAX_RATES.vat,
    ssclEnabled: true,
    ssclRate: TAX_RATES.sscl,
  };

  const settings: AppSettings = {
    company: {
      name: BRAND.name,
      logo: BRAND.logoUrl,
      address: BRAND.address,
      phone: BRAND.phone,
      secondaryPhone: BRAND.secondaryPhone,
      whatsappNumber: BRAND.whatsappNumber,
      email: BRAND.email,
      website: BRAND.website,
      tin: '134098210-7000',
      vatRegNo: 'VAT-134098210-7000',
      businessHours: BRAND.businessHours,
      googleMapsEmbedUrl: '',
    },
    tax: { ...defaultTax },
    quotation: {
      prefix: 'QT',
      validityDays: 14,
      defaultWarranty: '2 Years',
      paymentDetails:
        'Bank Transfer / Cash / Online Payment Accepted\n50% advance payment upon order confirmation; balance 50% upon installation & handover.',
      notes:
        '1. All prices are quoted in Sri Lankan Rupees (LKR).\n' +
        '2. Equipment carries official 2-year manufacturer warranty against manufacturing defects.\n' +
        '3. Standard installation includes weatherproof conduit cabling, mounting, and mobile app configuration.\n' +
        '4. This quotation is valid until the date stated above.',
    },
  };

  const products: Product[] = [
    {
      id: 'prod-01',
      name: 'Hikvision 4CH 2MP ColorVu Complete CCTV Kit',
      slug: 'hikvision-4ch-2mp-colorvu-kit',
      sku: 'SV-HK-4CH-CV',
      category: 'Complete CCTV Kits',
      brand: 'Hikvision',
      shortDescription: '4× 2MP Full-Time ColorVu Cameras + 4CH AcuSense DVR + 1TB Surveillance HDD + 60m Cabling.',
      specifications: '24/7 Full-Color Night Vision (20m)\n4CH 1080p Lite H.265+ DVR\n1TB WD Purple HDD Included\nHik-Connect Mobile & PC Viewing',
      price: 78500,
      comparePrice: 86000,
      warranty: '2 Years',
      imageUrl: makeProductSvg('4CH COLORVU KIT', '#DC2626', 'kit'),
      stockQty: 14,
      inStock: true,
      isFeatured: true,
      isActive: true,
      createdAt: addDays(today, -45),
      updatedAt: nowIso,
    },
    {
      id: 'prod-02',
      name: 'Hikvision 8CH 5MP AcuSense Hybrid CCTV Kit',
      slug: 'hikvision-8ch-5mp-acusense-kit',
      sku: 'SV-HK-8CH-AS5',
      category: 'Complete CCTV Kits',
      brand: 'Hikvision',
      shortDescription: '8× 5MP Smart Hybrid Light Cameras + 8CH 3K DVR + 2TB Surveillance HDD + Power Supply.',
      specifications: '5MP Super HD Resolution\nSmart Human & Vehicle Detection\n2TB Surveillance Hard Drive\nIP67 Weatherproof Metal Housing',
      price: 148000,
      comparePrice: 162000,
      warranty: '2 Years',
      imageUrl: makeProductSvg('8CH 5MP KIT', '#DC2626', 'kit'),
      stockQty: 8,
      inStock: true,
      isFeatured: true,
      isActive: true,
      createdAt: addDays(today, -40),
      updatedAt: nowIso,
    },
    {
      id: 'prod-03',
      name: 'Dahua 4CH WizSense 2MP Cooper Complete Package',
      slug: 'dahua-4ch-wizsense-2mp-package',
      sku: 'SV-DH-4CH-WS2',
      category: 'Complete CCTV Kits',
      brand: 'Dahua',
      shortDescription: '4× Dahua 2MP Built-in Mic Cameras + 4CH XVR + 1TB SkyHawk HDD + BNC/DC Accessories.',
      specifications: 'Built-in Audio Microphone\nSMD Plus Motion Filtering\nSmart Dual Illuminator (IR + Warm Light)\nDMSS Mobile App Support',
      price: 69500,
      comparePrice: null,
      warranty: '2 Years',
      imageUrl: makeProductSvg('DAHUA 4CH KIT', '#EF4444', 'kit'),
      stockQty: 11,
      inStock: true,
      isFeatured: false,
      isActive: true,
      createdAt: addDays(today, -36),
      updatedAt: nowIso,
    },
    {
      id: 'prod-04',
      name: 'EZVIZ EB8 4G LTE Solar Pan-Tilt Security Camera',
      slug: 'ezviz-eb8-4g-solar-ptz',
      sku: 'SV-EZ-EB8-4G',
      category: '4G Solar Cameras',
      brand: 'EZVIZ',
      shortDescription: 'Wire-free 4G SIM + Solar Panel 2K Pan-Tilt camera with GPS tracking and 10,400mAh battery.',
      specifications: '4G LTE SIM Connectivity (Dialog/Mobitel)\n2K 3MP Resolution with 360° Pan-Tilt\nIncluded 6W Monocrystalline Solar Panel\nActive Siren & Strobe Deterrence',
      price: 42500,
      comparePrice: 47000,
      warranty: '2 Years',
      imageUrl: makeProductSvg('4G SOLAR PTZ', '#F59E0B', 'solar'),
      stockQty: 18,
      inStock: true,
      isFeatured: true,
      isActive: true,
      createdAt: addDays(today, -30),
      updatedAt: nowIso,
    },
    {
      id: 'prod-05',
      name: 'Hikvision 4MP Solar-Powered 4G Bullet Camera Kit',
      slug: 'hikvision-4mp-solar-4g-bullet',
      sku: 'SV-HK-SOLAR-4G',
      category: '4G Solar Cameras',
      brand: 'Hikvision',
      shortDescription: 'Industrial off-grid 4G solar camera for estates, farms, and construction sites with 8W panel.',
      specifications: '4MP ColorVu Night Vision\nBuilt-in 4G LTE Modem & eMMC 64GB\nIP67 Weatherproof + 10Ah LiFePO4 Battery\nTwo-Way Audio Intercom',
      price: 58900,
      comparePrice: 64500,
      warranty: '2 Years',
      imageUrl: makeProductSvg('4MP 4G SOLAR', '#F59E0B', 'solar'),
      stockQty: 6,
      inStock: true,
      isFeatured: true,
      isActive: true,
      createdAt: addDays(today, -28),
      updatedAt: nowIso,
    },
    {
      id: 'prod-06',
      name: 'EZVIZ H8c 2K Outdoor 360° Motorized PTZ Camera',
      slug: 'ezviz-h8c-2k-outdoor-ptz',
      sku: 'SV-EZ-H8C-2K',
      category: '360° PTZ Cameras',
      brand: 'EZVIZ',
      shortDescription: 'Weatherproof outdoor Wi-Fi PTZ camera with AI human tracking and color night vision.',
      specifications: '2K 3MP Ultra-Sharp Video\n350° Pan / 80° Tilt Coverage\nAuto-Tracking & Preset Waypoints\nMicroSD Slot up to 512GB',
      price: 23500,
      comparePrice: 26500,
      warranty: '2 Years',
      imageUrl: makeProductSvg('EZVIZ H8C PTZ', '#38BDF8', 'ptz'),
      stockQty: 22,
      inStock: true,
      isFeatured: true,
      isActive: true,
      createdAt: addDays(today, -24),
      updatedAt: nowIso,
    },
    {
      id: 'prod-07',
      name: 'Dahua 4MP WizSense 25x Optical Zoom IP PTZ',
      slug: 'dahua-4mp-25x-ip-ptz',
      sku: 'SV-DH-PTZ-25X',
      category: '360° PTZ Cameras',
      brand: 'Dahua',
      shortDescription: 'Long-range 150m IR PoE+ PTZ dome for warehouses, factories, and commercial perimeters.',
      specifications: '25x Optical Zoom (4.8mm–120mm)\n150m Starlight IR Night Vision\nAuto-Tracking 3.0 & Perimeter Protection\nPoE+ (802.3at) & IP66 Rated',
      price: 135000,
      comparePrice: null,
      warranty: '2 Years',
      imageUrl: makeProductSvg('25X IP PTZ', '#38BDF8', 'ptz'),
      stockQty: 4,
      inStock: true,
      isFeatured: false,
      isActive: true,
      createdAt: addDays(today, -20),
      updatedAt: nowIso,
    },
    {
      id: 'prod-08',
      name: 'EZVIZ C6N 2MP Smart Wi-Fi Indoor Pan-Tilt Camera',
      slug: 'ezviz-c6n-2mp-indoor-wifi',
      sku: 'SV-EZ-C6N-2MP',
      category: 'Indoor Wi-Fi Cameras',
      brand: 'EZVIZ',
      shortDescription: 'Compact 360° indoor smart camera with sleep mode, two-way talk, and smart IR night vision.',
      specifications: '1080p Full HD Video\n360° Motorized Pan & Tilt\nTwo-Way Audio + Motion Tracking\nSupports 256GB MicroSD & CloudPlay',
      price: 11800,
      comparePrice: 13500,
      warranty: '2 Years',
      imageUrl: makeProductSvg('EZVIZ C6N WIFI', '#10B981', 'dome'),
      stockQty: 35,
      inStock: true,
      isFeatured: true,
      isActive: true,
      createdAt: addDays(today, -18),
      updatedAt: nowIso,
    },
    {
      id: 'prod-09',
      name: 'Hikvision 2MP Indoor Audio Wi-Fi Cube Camera',
      slug: 'hikvision-2mp-indoor-wifi-cube',
      sku: 'SV-HK-CUBE-2MP',
      category: 'Indoor Wi-Fi Cameras',
      brand: 'Hikvision',
      shortDescription: 'PIR human detection indoor Wi-Fi camera ideal for offices, cashier counters, and nurseries.',
      specifications: '2MP 1080p Dual-Stream\nBuilt-in PIR Sensor (10m)\nTwo-Way Audio & 10m IR\n12V DC / PoE Supported',
      price: 16500,
      comparePrice: null,
      warranty: '2 Years',
      imageUrl: makeProductSvg('WIFI CUBE 2MP', '#10B981', 'dome'),
      stockQty: 19,
      inStock: true,
      isFeatured: false,
      isActive: true,
      createdAt: addDays(today, -14),
      updatedAt: nowIso,
    },
    {
      id: 'prod-10',
      name: 'Western Digital Purple 2TB Surveillance Hard Drive',
      slug: 'wd-purple-2tb-surveillance-hdd',
      sku: 'SV-WD-PUR-2TB',
      category: 'Storage & Accessories',
      brand: 'Western Digital',
      shortDescription: 'Engineered for 24/7 always-on HD DVR/NVR security systems with AllFrame AI technology.',
      specifications: '2TB Capacity (3.5" SATA 6Gb/s)\n180TB/year Workload Rating\nSupports up to 64 HD Cameras\nLow Power & Tarnish-Resistant',
      price: 22900,
      comparePrice: 25500,
      warranty: '2 Years',
      imageUrl: makeProductSvg('WD PURPLE 2TB', '#A855F7', 'hdd'),
      stockQty: 26,
      inStock: true,
      isFeatured: false,
      isActive: true,
      createdAt: addDays(today, -10),
      updatedAt: nowIso,
    },
    {
      id: 'prod-11',
      name: 'Western Digital Purple 4TB Pro Surveillance HDD',
      slug: 'wd-purple-4tb-pro-hdd',
      sku: 'SV-WD-PUR-4TB',
      category: 'Storage & Accessories',
      brand: 'Western Digital',
      shortDescription: 'High-capacity 4TB surveillance drive built for multi-bay NVRs and AI analytics recorders.',
      specifications: '4TB Capacity (256MB Cache)\n550TB/year Enterprise Workload\nAllFrame AI Frame-Loss Reduction\n24/7 Continuous Recording Rated',
      price: 38500,
      comparePrice: null,
      warranty: '2 Years',
      imageUrl: makeProductSvg('WD PURPLE 4TB', '#A855F7', 'hdd'),
      stockQty: 12,
      inStock: true,
      isFeatured: false,
      isActive: true,
      createdAt: addDays(today, -7),
      updatedAt: nowIso,
    },
  ];

  const clients: Client[] = [
    {
      id: 'cl-demo-1',
      companyName: 'Southern Pearl Resort & Spa',
      contactName: 'Kasun Wijesinghe',
      email: 'kasun@southernpearl.lk',
      phone: '+94 77 412 8890',
      address: 'No. 42, Beach Road, Polhena',
      city: 'Matara',
      taxId: '114892340-7000',
      createdAt: addDays(today, -60),
    },
    {
      id: 'cl-demo-2',
      companyName: 'Lanka Spice & Tea Exports (Pvt) Ltd',
      contactName: 'Dilani Jayasuriya',
      email: 'dilani@lankaspice.lk',
      phone: '+94 71 890 3344',
      address: 'Plot 14, Industrial Estate, Koggala',
      city: 'Galle',
      taxId: '409223110-7000',
      createdAt: addDays(today, -48),
    },
    {
      id: 'cl-demo-3',
      companyName: 'Ruhuna MedCare Diagnostics',
      contactName: 'Dr. Ashan Senanayake',
      email: 'ashan@ruhunamedcare.lk',
      phone: '+94 76 554 2100',
      address: '118 Akuressa Road',
      city: 'Matara',
      taxId: '229840123-7000',
      createdAt: addDays(today, -35),
    },
    {
      id: 'cl-demo-4',
      companyName: 'OceanView Supermart',
      contactName: 'Roshan De Silva',
      email: 'roshan@oceanviewmart.lk',
      phone: '+94 77 339 1122',
      address: '75 Main Street',
      city: 'Weligama',
      createdAt: addDays(today, -25),
    },
    {
      id: 'cl-demo-5',
      companyName: 'Serendib Logistics Hub',
      contactName: 'Nimal Perera',
      email: 'nimal@serendiblogistics.lk',
      phone: '+94 71 234 5678',
      address: 'No. 18, Baseline Road',
      city: 'Colombo 09',
      taxId: '114567890-7000',
      createdAt: addDays(today, -18),
    },
    {
      id: 'cl-demo-6',
      companyName: 'GreenValley Tea Plantation',
      contactName: 'Tharindu Bandara',
      email: 'tharindu@greenvalleytea.lk',
      phone: '+94 78 661 9045',
      address: 'Deniyaya Estate Road',
      city: 'Deniyaya',
      createdAt: addDays(today, -12),
    },
  ];

  const buildSeedQuote = (params: {
    seq: number;
    clientId: string;
    status: QuotationStatus;
    issueOffset: number;
    validityDays?: number;
    installationSite: string;
    discountType?: 'percentage' | 'fixed';
    discountValue?: number;
    items: Omit<QuotationItem, 'id'>[];
  }): Quotation => {
    const client = clients.find((c) => c.id === params.clientId)!;
    const issueDate = addDays(today, params.issueOffset);
    const validityDays = params.validityDays ?? 14;
    const validUntil = addDays(issueDate, validityDays);
    const discountType = params.discountType ?? 'percentage';
    const discountValue = params.discountValue ?? 0;
    const items: QuotationItem[] = params.items.map((item, idx) => ({
      ...item,
      id: `qi-demo-${params.seq}-${idx + 1}`,
    }));
    const totals = calculateQuotationTotals(items, { type: discountType, value: discountValue }, defaultTax);

    return {
      id: `qt-demo-${params.seq}`,
      quoteNumber: `QT-${year}-${String(params.seq).padStart(4, '0')}`,
      status: params.status,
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
      installationSite: params.installationSite,
      issueDate,
      validUntil,
      validityDays,
      items,
      discountType,
      discountValue,
      tax: { ...defaultTax },
      totals,
      notes: settings.quotation.notes,
      createdAt: new Date(issueDate).toISOString(),
      updatedAt: nowIso,
    };
  };

  const quotations: Quotation[] = [
    buildSeedQuote({
      seq: 1,
      clientId: 'cl-demo-1',
      status: 'approved',
      issueOffset: -22,
      installationSite: 'Polhena Beachfront Resort — Main Building & Poolside',
      discountType: 'percentage',
      discountValue: 5,
      items: [
        { description: 'Hikvision 8CH 5MP AcuSense Hybrid CCTV Kit', warranty: '2 Years', quantity: 2, unitPrice: 148000 },
        { description: 'EZVIZ H8c 2K Outdoor 360° Motorized PTZ Camera', warranty: '2 Years', quantity: 3, unitPrice: 23500 },
        { description: 'Weatherproof Conduit Cabling & Commissioning', warranty: '1 Year', quantity: 1, unitPrice: 45000 },
      ],
    }),
    buildSeedQuote({
      seq: 2,
      clientId: 'cl-demo-2',
      status: 'approved',
      issueOffset: -15,
      installationSite: 'Koggala Export Packaging Warehouse',
      items: [
        { description: 'Dahua 4MP WizSense 25x Optical Zoom IP PTZ', warranty: '2 Years', quantity: 2, unitPrice: 135000 },
        { description: 'Western Digital Purple 4TB Pro Surveillance HDD', warranty: '2 Years', quantity: 2, unitPrice: 38500 },
        { description: 'Structured PoE Cabling & Rack Termination', warranty: '1 Year', quantity: 1, unitPrice: 32000 },
      ],
    }),
    buildSeedQuote({
      seq: 3,
      clientId: 'cl-demo-6',
      status: 'pending',
      issueOffset: -3,
      installationSite: 'Deniyaya Tea Estate — Perimeter & Weighbridge',
      items: [
        { description: 'Hikvision 4MP Solar-Powered 4G Bullet Camera Kit', warranty: '2 Years', quantity: 4, unitPrice: 58900 },
        { description: 'Pole Mounting & Solar Alignment Service', warranty: '1 Year', quantity: 4, unitPrice: 6500 },
      ],
    }),
    buildSeedQuote({
      seq: 4,
      clientId: 'cl-demo-3',
      status: 'pending',
      issueOffset: -2,
      installationSite: 'Ruhuna MedCare — Reception & Lab Corridors',
      discountType: 'fixed',
      discountValue: 10000,
      items: [
        { description: 'Hikvision 4CH 2MP ColorVu Complete CCTV Kit', warranty: '2 Years', quantity: 1, unitPrice: 78500 },
        { description: 'EZVIZ C6N 2MP Smart Wi-Fi Indoor Pan-Tilt Camera', warranty: '2 Years', quantity: 4, unitPrice: 11800 },
      ],
    }),
    buildSeedQuote({
      seq: 5,
      clientId: 'cl-demo-4',
      status: 'draft',
      issueOffset: 0,
      installationSite: 'Weligama Supermart — Checkout & Aisles',
      items: [
        { description: 'Dahua 4CH WizSense 2MP Cooper Complete Package', warranty: '2 Years', quantity: 2, unitPrice: 69500 },
        { description: 'Hikvision 2MP Indoor Audio Wi-Fi Cube Camera', warranty: '2 Years', quantity: 2, unitPrice: 16500 },
      ],
    }),
    buildSeedQuote({
      seq: 6,
      clientId: 'cl-demo-5',
      status: 'expired',
      issueOffset: -30,
      validityDays: 14,
      installationSite: 'Colombo 09 Loading Bay',
      items: [
        { description: 'Hikvision 8CH 5MP AcuSense Hybrid CCTV Kit', warranty: '2 Years', quantity: 1, unitPrice: 148000 },
      ],
    }),
    buildSeedQuote({
      seq: 7,
      clientId: 'cl-demo-3',
      status: 'rejected',
      issueOffset: -19,
      installationSite: 'Matara Annex Parking Lot',
      items: [
        { description: 'EZVIZ EB8 4G LTE Solar Pan-Tilt Security Camera', warranty: '2 Years', quantity: 2, unitPrice: 42500 },
      ],
    }),
  ];

  const buildSeedInvoice = (params: {
    seq: number;
    quoteIndex: number;
    status: InvoiceStatus;
    issueOffset: number;
    dueOffset: number;
    paymentMethod?: string;
    share?: number;
  }): Invoice => {
    const q = quotations[params.quoteIndex];
    const issueDate = addDays(today, params.issueOffset);
    const dueDate = addDays(today, params.dueOffset);
    const share = params.share ?? 1;
    const amount = Math.round(q.totals.grandTotal * share * 100) / 100;

    return {
      id: `inv-demo-${params.seq}`,
      invoiceNumber: `INV-${year}-${String(params.seq).padStart(4, '0')}`,
      quotationId: q.id,
      quotationNumber: q.quoteNumber,
      clientId: q.clientId,
      clientName: q.client.companyName,
      client: { ...q.client },
      installationSite: q.installationSite,
      items: q.items.map((item) => ({ ...item })),
      discountType: q.discountType,
      discountValue: q.discountValue,
      tax: { ...q.tax },
      totals: { ...q.totals },
      amount,
      notes: q.notes,
      paymentDetails: settings.quotation.paymentDetails,
      paymentMethod: params.paymentMethod,
      status: params.status,
      issueDate,
      dueDate,
      paidAt: params.status === 'paid' ? new Date(issueDate).toISOString() : null,
    };
  };

  const invoices: Invoice[] = [
    buildSeedInvoice({
      seq: 1,
      quoteIndex: 0,
      status: 'paid',
      issueOffset: -20,
      dueOffset: -6,
      paymentMethod: 'Bank Transfer',
      share: 0.5,
    }),
    buildSeedInvoice({
      seq: 2,
      quoteIndex: 0,
      status: 'unpaid',
      issueOffset: -3,
      dueOffset: 11,
      share: 0.5,
    }),
    buildSeedInvoice({
      seq: 3,
      quoteIndex: 1,
      status: 'unpaid', // dynamically becomes overdue since dueDate < today
      issueOffset: -18,
      dueOffset: -4,
      share: 1,
    }),
    buildSeedInvoice({
      seq: 4,
      quoteIndex: 1,
      status: 'paid',
      issueOffset: -12,
      dueOffset: 2,
      paymentMethod: 'Cash',
      share: 0.5,
    }),
    buildSeedInvoice({
      seq: 5,
      quoteIndex: 6,
      status: 'cancelled',
      issueOffset: -17,
      dueOffset: -3,
      share: 1,
    }),
  ];

  return {
    schemaVersion: DEMO_SCHEMA_VERSION,
    settings,
    products,
    clients,
    quotations,
    invoices,
  };
}
