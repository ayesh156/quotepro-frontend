/**
 * Merge-friendly white-label brand configuration.
 *
 * When `VITE_DEMO_MODE=true`, exports the Sentinel Vision / Nebula Infinite
 * live demo identity with an inline SVG data-URI logo so assets never break
 * under subpath deployments (`/demo/quote-pro/`). Otherwise exports the
 * production LC Security brand configuration.
 */

export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

/**
 * Resolves a public-folder asset path against Vite's configured `BASE_URL`
 * so `/bg-image.jpg` and `/logo.jpg` work in both root (`/`) and subpath builds.
 */
export function resolveAssetUrl(assetPath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${assetPath.replace(/^\/+/, '')}`;
}

/** Crisp inline SVG data-URI logo for Sentinel Vision Demo Mode. */
const DEMO_LOGO_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">' +
      '<rect width="64" height="64" rx="14" fill="#0F294A"/>' +
      '<path d="M32 10L50 18V31C50 42.5 42.3 52.1 32 55C21.7 52.1 14 42.5 14 31V18L32 10Z" fill="#1E3A8A" stroke="#60A5FA" stroke-width="2.2"/>' +
      '<circle cx="32" cy="31" r="9.5" fill="#0B1E38" stroke="#FFFFFF" stroke-width="2.2"/>' +
      '<circle cx="32" cy="31" r="4" fill="#DC2626"/>' +
      '<circle cx="34" cy="29" r="1.4" fill="#FFFFFF"/>' +
    '</svg>',
  );

export interface BrandConfig {
  name: string;
  shortName: string;
  headerTitle: string;
  tagline: string;
  logo: string;
  logoUrl: string;
  favicon: string;
  bgImage: string;
  bgImageUrl: string;
  address: string;
  phone: string;
  secondaryPhone: string;
  combinedPhone: string;
  whatsappNumber: string;
  email: string;
  website: string;
  businessHours: string;
}

const DEMO_BRAND: BrandConfig = {
  name: 'Sentinel Vision — CCTV & Security Solutions',
  shortName: 'QuotePro Live Demo',
  headerTitle: 'SENTINEL VISION — DEMO',
  tagline: 'Powered by Nebula Infinite',
  logo: DEMO_LOGO_SVG,
  logoUrl: DEMO_LOGO_SVG,
  favicon: resolveAssetUrl('favicon.ico'),
  bgImage: resolveAssetUrl('bg-image.jpg'),
  bgImageUrl: resolveAssetUrl('bg-image.jpg'),
  address: 'No. 88, Tech Plaza, Main Street, Matara, Sri Lanka',
  phone: '+94 78 323 3760',
  secondaryPhone: '+94 41 222 8890',
  combinedPhone: '+94 78 323 3760 / +94 41 222 8890',
  whatsappNumber: '+94 78 323 3760',
  email: 'hello@nebulainfinite.com',
  website: 'https://nebulainfinite.com',
  businessHours: 'Mon – Sat: 8:30 AM – 6:30 PM',
};

const PROD_BRAND: BrandConfig = {
  name: 'LC Security - CCTV & Solutions',
  shortName: 'LC SECURITY',
  headerTitle: 'LC SECURITY - CCTV & SOLUTIONS',
  tagline: 'CCTV & SOLUTIONS',
  logo: resolveAssetUrl('logo.jpg'),
  logoUrl: resolveAssetUrl('logo.jpg'),
  favicon: resolveAssetUrl('favicon.ico'),
  bgImage: resolveAssetUrl('bg-image.jpg'),
  bgImageUrl: resolveAssetUrl('bg-image.jpg'),
  address: 'Seenipella, Mulatiyana, Sri Lanka, 81071',
  phone: '+94 71 250 0068',
  secondaryPhone: '+94 71 240 5168',
  combinedPhone: '+94 71 250 0068 / +94 71 240 5168',
  whatsappNumber: '+94 71 250 0068',
  email: 'chathurangalasantha819@gmail.com',
  website: '',
  businessHours: 'Always open',
};

/** Active brand identity resolved from `VITE_DEMO_MODE`. */
export const BRAND: BrandConfig = IS_DEMO_MODE ? DEMO_BRAND : PROD_BRAND;
