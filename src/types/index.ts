export type TabId = 'cases' | 'vault' | 'ladder' | 'export';

export type ThemeMode = 'light' | 'dark';

export type CaseCategory =
  | 'Electronics/Laptop'
  | 'E-Commerce'
  | 'Airline'
  | 'Telecom'
  | 'Fintech/Quick-Commerce'
  | 'Other';

export type EvidenceCategory =
  | 'Invoice'
  | 'Job Sheet / RMA'
  | 'Support Chat'
  | 'Email Thread'
  | 'Proof of Defect'
  | 'Payment Receipt';

export type EvidenceMediaType = 'image' | 'pdf' | 'audio' | 'video';

export type EscalationLevel = 1 | 2 | 3 | 4;

export interface ComplainantDetails {
  name: string;
  email: string;
  phone: string;
  cityState: string;
}

export interface OppositePartyDetails {
  name: string;
  registeredAddress: string;
}

export interface DisputeCase {
  id: string;
  title: string;
  brandName: string;
  category: CaseCategory;
  productName: string;
  orderId: string;
  purchaseDate: string; // YYYY-MM-DD
  causeOfActionDate: string; // YYYY-MM-DD
  amountPaid: number; // INR
  compensationClaimed: number; // INR
  complainant: ComplainantDetails;
  oppositeParty: OppositePartyDetails;
  customOfficerEmail?: string; // Optional Grievance/Nodal email for unlisted brands
  currentLevel: EscalationLevel;
  lastEscalationDate: string; // YYYY-MM-DD or ''
  issueSummary: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface EvidenceItem {
  id: string;
  caseId: string;
  timestamp: string; // ISO string
  category: EvidenceCategory;
  mediaType?: EvidenceMediaType; // Defaults to 'image' for backward compatibility
  fileName?: string;
  mimeType?: string;
  fileBlob?: Blob; // Stored in IndexedDB for PDF/audio/small video <= 5 MB
  storedLocally?: boolean; // false for >5 MB metadata-only references
  cloudLink?: string; // Optional Google Drive / OneDrive share URL
  durationNote?: string; // Optional duration or summary note for audio/video/PDF
  sourceUrl?: string;
  sourceTitle?: string;
  note: string;
  imageDataUrl: string; // Compressed image/jpeg data URL for images; '' for non-image media
  sizeBytes: number;
}

export interface CaseExportBundle {
  schemaVersion: 1;
  exportedAt: string;
  disputeCase: DisputeCase;
  evidence: EvidenceItem[];
}

export interface BrandContactLevel {
  email?: string;
  portalUrl?: string;
  phone?: string;
  sla?: string;
  notes?: string;
}

export type DirectoryCategory =
  | 'Electronics/Laptop'
  | 'E-Commerce'
  | 'Airline'
  | 'Telecom'
  | 'Quick-Commerce & Food'
  | 'Fintech & Banking';

export interface BrandEscalation {
  id: string;
  brand: string;
  category: DirectoryCategory;
  domains: string[];
  level1: BrandContactLevel;
  level2: BrandContactLevel;
  level3: BrandContactLevel;
  officialGrievanceUrl: string;
  lastVerified: string;
}

export interface NchPartner {
  brand: string;
  legalName: string;
}

export interface ActiveTabInfo {
  url: string;
  title: string;
}

export interface CaptureTabPayload {
  dataUrl: string;
  url: string;
  title: string;
  capturedAt: string;
}

export type BgRequest =
  | { type: 'CAPTURE_TAB' }
  | { type: 'GET_ACTIVE_TAB_URL' };

export type BgResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };
