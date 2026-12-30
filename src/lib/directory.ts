import rawDirectory from '../data/escalationDirectory.json';
import rawNchPartners from '../data/nchPartners.json';
import type {
  BrandEscalation,
  CaseCategory,
  DirectoryCategory,
  NchPartner,
} from '../types';

export const ESCALATION_DIRECTORY: BrandEscalation[] = rawDirectory as BrandEscalation[];

export const NCH_CONVERGENCE_PARTNERS: NchPartner[] = rawNchPartners as NchPartner[];

export const DIRECTORY_CATEGORIES: DirectoryCategory[] = [
  'Electronics/Laptop',
  'E-Commerce',
  'Airline',
  'Telecom',
  'Quick-Commerce & Food',
  'Fintech & Banking',
];

export const LEVEL4_GOVT_PORTALS = {
  nch: {
    name: 'National Consumer Helpline (NCH)',
    shortName: 'NCH — Dept. of Consumer Affairs',
    helpline: '1915',
    whatsapp: '8800001915',
    url: 'https://consumerhelpline.gov.in/',
    description:
      'Free government mediation portal. Log a docket if Level 2/3 ignores you — companies respond quickly to NCH tickets.',
  },
  ejagriti: {
    name: 'e-Jagriti Consumer Commission Portal',
    shortName: 'e-Jagriti — Online Case Filing',
    url: 'https://e-jagriti.gov.in/',
    description:
      'Official portal to file formal District, State, or National Consumer Commission cases online with your PDF evidence packet.',
  },
} as const;

export function mapDirectoryCategoryToCaseCategory(
  dirCategory: DirectoryCategory
): CaseCategory {
  if (
    dirCategory === 'Quick-Commerce & Food' ||
    dirCategory === 'Fintech & Banking'
  ) {
    return 'Fintech/Quick-Commerce';
  }
  return dirCategory;
}

const TIER1_LEGAL_NAMES: Record<string, string> = {
  asus: 'ASUS India Pvt. Ltd.',
  hp: 'HP India Sales Pvt. Ltd.',
  dell: 'Dell International Services India Pvt. Ltd.',
  lenovo: 'Lenovo (India) Pvt. Ltd.',
  apple: 'Apple India Pvt. Ltd.',
  samsung: 'Samsung India Electronics Pvt. Ltd.',
  oneplus: 'OnePlus Technology India Pvt. Ltd.',
  boat: 'Imagine Marketing Ltd. (boAt)',
  'amazon-india': 'Amazon Seller Services Pvt. Ltd.',
  flipkart: 'Flipkart Internet Pvt. Ltd.',
  myntra: 'Myntra Designs Pvt. Ltd.',
  ajio: 'Reliance Retail Ltd. (AJIO)',
  indigo: 'InterGlobe Aviation Ltd. (IndiGo)',
  'air-india': 'Air India Ltd.',
  'akasa-air': 'SNV Aviation Pvt. Ltd. (Akasa Air)',
  jio: 'Reliance Jio Infocomm Ltd.',
  airtel: 'Bharti Airtel Ltd.',
  vi: 'Vodafone Idea Ltd.',
  swiggy: 'Swiggy Ltd. (Bundl Technologies)',
  zomato: 'Eternal Ltd. (Zomato)',
  blinkit: 'Blink Commerce Pvt. Ltd.',
  zepto: 'Kiranakart Technologies Pvt. Ltd. (Zepto)',
  paytm: 'One97 Communications Ltd. (Paytm)',
  phonepe: 'PhonePe Pvt. Ltd.',
  'hdfc-bank': 'HDFC Bank Ltd.',
};

export function getTier1LegalName(brand: BrandEscalation): string {
  return TIER1_LEGAL_NAMES[brand.id] ?? brand.brand;
}

export function extractHostname(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.hostname) return null;
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function matchBrandByUrl(rawUrl: string): BrandEscalation | null {
  const host = extractHostname(rawUrl);
  if (!host) return null;

  for (const entry of ESCALATION_DIRECTORY) {
    for (const domain of entry.domains) {
      const normalized = domain.toLowerCase().replace(/^www\./, '');
      if (host === normalized || host.endsWith(`.${normalized}`)) {
        return entry;
      }
    }
  }
  return null;
}

export function matchBrandByName(brandName: string): BrandEscalation | null {
  const q = brandName.trim().toLowerCase();
  if (!q) return null;

  const exact = ESCALATION_DIRECTORY.find((b) => b.brand.toLowerCase() === q);
  if (exact) return exact;

  return (
    ESCALATION_DIRECTORY.find(
      (b) =>
        b.brand.toLowerCase().includes(q) ||
        q.includes(b.brand.toLowerCase()) ||
        b.id.toLowerCase() === q
    ) ?? null
  );
}

/**
 * Fast client-side search across all ~2,345 Official NCH Convergence Partners.
 * Ranks prefix matches ahead of substring matches and caps returned items for snappy 60fps UI.
 */
export function searchNchPartners(query: string, limit = 25): {
  matches: NchPartner[];
  totalCount: number;
} {
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      matches: NCH_CONVERGENCE_PARTNERS.slice(0, limit),
      totalCount: NCH_CONVERGENCE_PARTNERS.length,
    };
  }

  const startsWith: NchPartner[] = [];
  const contains: NchPartner[] = [];

  for (const p of NCH_CONVERGENCE_PARTNERS) {
    const bLower = p.brand.toLowerCase();
    const lLower = p.legalName.toLowerCase();
    if (bLower.startsWith(q) || lLower.startsWith(q)) {
      startsWith.push(p);
    } else if (bLower.includes(q) || lLower.includes(q)) {
      contains.push(p);
    }
  }

  const combined = [...startsWith, ...contains];
  return {
    matches: combined.slice(0, limit),
    totalCount: combined.length,
  };
}

export interface BrandSuggestion {
  key: string;
  tier: 1 | 2;
  brand: string;
  legalName: string;
  caseCategory?: CaseCategory;
  badge: 'Verified Ladder' | 'NCH Partner';
}

/**
 * Returns up to `limit` (default 6) autocomplete suggestions across Tier 1 (curated)
 * and Tier 2 (NCH Convergence Partners), prioritizing Tier 1 & prefix matches.
 */
export function getBrandSuggestions(query: string, limit = 6): BrandSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const tier1Prefix: BrandSuggestion[] = [];
  const tier1Contains: BrandSuggestion[] = [];
  const seenBrands = new Set<string>();

  for (const b of ESCALATION_DIRECTORY) {
    const bLower = b.brand.toLowerCase();
    const legal = getTier1LegalName(b);
    const lLower = legal.toLowerCase();
    const domainHit = b.domains.some((d) => d.toLowerCase().includes(q));

    if (bLower.startsWith(q) || lLower.startsWith(q)) {
      seenBrands.add(bLower);
      tier1Prefix.push({
        key: `t1-${b.id}`,
        tier: 1,
        brand: b.brand,
        legalName: legal,
        caseCategory: mapDirectoryCategoryToCaseCategory(b.category),
        badge: 'Verified Ladder',
      });
    } else if (bLower.includes(q) || lLower.includes(q) || domainHit) {
      seenBrands.add(bLower);
      tier1Contains.push({
        key: `t1-${b.id}`,
        tier: 1,
        brand: b.brand,
        legalName: legal,
        caseCategory: mapDirectoryCategoryToCaseCategory(b.category),
        badge: 'Verified Ladder',
      });
    }
  }

  const results: BrandSuggestion[] = [...tier1Prefix, ...tier1Contains].slice(0, limit);
  if (results.length >= limit) {
    return results;
  }

  const remaining = limit - results.length;
  const nch = searchNchPartners(q, remaining + 6);
  for (const p of nch.matches) {
    if (results.length >= limit) break;
    const normBrand = p.brand.toLowerCase().replace(/\.(com|in)$/, '').trim();
    if (seenBrands.has(p.brand.toLowerCase()) || seenBrands.has(normBrand)) continue;
    seenBrands.add(p.brand.toLowerCase());
    results.push({
      key: `t2-${p.brand}-${p.legalName}`,
      tier: 2,
      brand: p.brand,
      legalName: p.legalName,
      badge: 'NCH Partner',
    });
  }

  return results;
}

function normalizeCompanyKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\.(com|in|co\.in)$/, '')
    .replace(/\s+/g, ' ');
}

/**
 * Checks whether a brand or its legal entity name exists in either Tier 1 (curated)
 * or Tier 2 (Official NCH Convergence Partners).
 */
export function isBrandListedInDirectory(
  brandName: string,
  legalName?: string
): boolean {
  const bTrim = brandName.trim();
  const lTrim = legalName?.trim() ?? '';
  if (!bTrim && !lTrim) return true;

  if (bTrim && matchBrandByName(bTrim)) return true;
  if (lTrim && matchBrandByName(lTrim)) return true;

  const bNorm = normalizeCompanyKey(bTrim);
  const lNorm = normalizeCompanyKey(lTrim);

  for (const p of NCH_CONVERGENCE_PARTNERS) {
    const pb = normalizeCompanyKey(p.brand);
    const pl = normalizeCompanyKey(p.legalName);
    if (bNorm && (pb === bNorm || pl === bNorm)) return true;
    if (lNorm && (pb === lNorm || pl === lNorm)) return true;
  }

  return false;
}

export function buildGoogleOfficerSearchUrl(companyName: string): string {
  const clean = companyName.trim();
  const query = `"${clean}" "grievance officer" OR "nodal officer" email`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
