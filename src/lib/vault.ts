import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CaseExportBundle, DisputeCase, EvidenceItem } from '../types';
import { createSampleProofImage } from './imageUtils';

interface EscalateInDB extends DBSchema {
  cases: {
    key: string;
    value: DisputeCase;
    indexes: { 'by-updated': string };
  };
  evidence: {
    key: string;
    value: EvidenceItem;
    indexes: { 'by-case': string };
  };
}

const DB_NAME = 'EscalateIN_Vault';
const DB_VERSION = 1;

export const MAX_LOCAL_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB guard for IndexedDB blobs

let dbPromise: Promise<IDBPDatabase<EscalateInDB>> | null = null;

function getDb(): Promise<IDBPDatabase<EscalateInDB>> {
  if (!dbPromise) {
    dbPromise = openDB<EscalateInDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('cases')) {
          const caseStore = db.createObjectStore('cases', { keyPath: 'id' });
          caseStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('evidence')) {
          const evidenceStore = db.createObjectStore('evidence', { keyPath: 'id' });
          evidenceStore.createIndex('by-case', 'caseId');
        }
      },
    });
  }
  return dbPromise;
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function getAllCases(): Promise<DisputeCase[]> {
  const db = await getDb();
  const cases = await db.getAll('cases');
  return cases.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getCaseById(caseId: string): Promise<DisputeCase | undefined> {
  const db = await getDb();
  return db.get('cases', caseId);
}

export async function saveCase(disputeCase: DisputeCase): Promise<DisputeCase> {
  const db = await getDb();
  const updated: DisputeCase = {
    ...disputeCase,
    updatedAt: new Date().toISOString(),
  };
  await db.put('cases', updated);
  return updated;
}

export async function deleteCase(caseId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['cases', 'evidence'], 'readwrite');
  await tx.objectStore('cases').delete(caseId);

  const evidenceIndex = tx.objectStore('evidence').index('by-case');
  let cursor = await evidenceIndex.openCursor(IDBKeyRange.only(caseId));
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function getEvidenceByCase(caseId: string): Promise<EvidenceItem[]> {
  const db = await getDb();
  const items = await db.getAllFromIndex('evidence', 'by-case', caseId);
  return items
    .map((item) => ({
      ...item,
      mediaType: item.mediaType ?? 'image',
    }))
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export async function saveEvidence(item: EvidenceItem): Promise<EvidenceItem> {
  const db = await getDb();
  const normalized: EvidenceItem = {
    ...item,
    mediaType: item.mediaType ?? 'image',
  };
  await db.put('evidence', normalized);
  return normalized;
}

export async function deleteEvidence(evidenceId: string): Promise<void> {
  const db = await getDb();
  await db.delete('evidence', evidenceId);
}

export async function exportCaseBundle(caseId: string): Promise<CaseExportBundle> {
  const disputeCase = await getCaseById(caseId);
  if (!disputeCase) {
    throw new Error('Case not found in local vault.');
  }
  const evidence = await getEvidenceByCase(caseId);
  // Strip raw binary Blob objects before JSON serialization; preserve imageDataUrl & all metadata/cloudLinks
  const serializableEvidence: EvidenceItem[] = evidence.map((item) => {
    const { fileBlob: _blob, ...rest } = item;
    return {
      ...rest,
      storedLocally: (item.mediaType ?? 'image') === 'image' ? true : false,
    };
  });

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    disputeCase,
    evidence: serializableEvidence,
  };
}

export async function importCaseBundle(rawJson: string): Promise<DisputeCase> {
  const parsed = JSON.parse(rawJson) as Partial<CaseExportBundle>;
  if (!parsed || parsed.schemaVersion !== 1 || !parsed.disputeCase) {
    throw new Error('Invalid EscalateIN backup file. Expected a valid .json case export.');
  }

  const now = new Date().toISOString();
  const newCaseId = generateId('case');
  const importedCase: DisputeCase = {
    ...parsed.disputeCase,
    id: newCaseId,
    createdAt: parsed.disputeCase.createdAt || now,
    updatedAt: now,
  };

  const db = await getDb();
  const tx = db.transaction(['cases', 'evidence'], 'readwrite');
  await tx.objectStore('cases').put(importedCase);

  const evidenceList = Array.isArray(parsed.evidence) ? parsed.evidence : [];
  for (const item of evidenceList) {
    if (!item || typeof item !== 'object') continue;
    const mediaType = item.mediaType ?? 'image';
    if (mediaType === 'image' && typeof item.imageDataUrl !== 'string') continue;

    await tx.objectStore('evidence').put({
      ...item,
      id: generateId('ev'),
      caseId: newCaseId,
      mediaType,
      imageDataUrl: typeof item.imageDataUrl === 'string' ? item.imageDataUrl : '',
    });
  }

  await tx.done;
  return importedCase;
}

function daysAgoIsoDate(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function createSampleCaseAndEvidence(): Promise<{
  disputeCase: DisputeCase;
  evidence: EvidenceItem[];
}> {
  const now = new Date().toISOString();
  const caseId = generateId('case');

  const sampleCase: DisputeCase = {
    id: caseId,
    title: 'ASUS Zenbook 14 OLED — Unresolved Display & Motherboard Fault',
    brandName: 'ASUS',
    category: 'Electronics/Laptop',
    productName: 'ASUS Zenbook 14 OLED (UX3405MA, 16GB/1TB)',
    orderId: 'OD-408-9921450-3312 / RMA INBLR-2603-7741',
    purchaseDate: daysAgoIsoDate(95),
    causeOfActionDate: daysAgoIsoDate(28),
    amountPaid: 94990,
    compensationClaimed: 25000,
    complainant: {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@example.in',
      phone: '+91 98765 43210',
      cityState: 'Bengaluru, Karnataka',
    },
    oppositeParty: {
      name: 'ASUS India Pvt. Ltd.',
      registeredAddress:
        '402, Supreme Chambers, Veera Desai Road, Andheri West, Mumbai, Maharashtra 400053',
    },
    currentLevel: 2,
    lastEscalationDate: daysAgoIsoDate(9),
    issueSummary:
      'Laptop suffered repeated display flickering and sudden motherboard shutdown within 3 months of purchase. Deposited at authorized service centre under warranty; repair has been pending for over 3 weeks citing spare-part unavailability with no replacement or refund offered.',
    createdAt: now,
    updatedAt: now,
  };

  const invoiceImg = createSampleProofImage('invoice');
  const jobsheetImg = createSampleProofImage('jobsheet');
  const emailImg = createSampleProofImage('email');

  const sampleEvidence: EvidenceItem[] = [
    {
      id: generateId('ev'),
      caseId,
      timestamp: new Date(Date.now() - 95 * 86_400_000).toISOString(),
      category: 'Invoice',
      mediaType: 'image',
      storedLocally: true,
      sourceUrl: 'https://www.asus.com/in/store/',
      sourceTitle: 'ASUS India Tax Invoice',
      note: 'Tax invoice showing full payment of ₹94,990 including GST and 1-year warranty.',
      imageDataUrl: invoiceImg.dataUrl,
      sizeBytes: invoiceImg.sizeBytes,
    },
    {
      id: generateId('ev'),
      caseId,
      timestamp: new Date(Date.now() - 28 * 86_400_000).toISOString(),
      category: 'Job Sheet / RMA',
      mediaType: 'image',
      storedLocally: true,
      note: 'Authorized service centre job sheet (RMA INBLR-2603-7741) confirming motherboard & OLED fault.',
      imageDataUrl: jobsheetImg.dataUrl,
      sizeBytes: jobsheetImg.sizeBytes,
    },
    {
      id: generateId('ev'),
      caseId,
      timestamp: new Date(Date.now() - 9 * 86_400_000).toISOString(),
      category: 'Email Thread',
      mediaType: 'image',
      storedLocally: true,
      sourceUrl: 'https://www.asus.com/in/support/',
      sourceTitle: 'ASUS Support Escalation Email',
      note: 'Follow-up email sent after 21 days of delay requesting replacement or full refund; no resolution received.',
      imageDataUrl: emailImg.dataUrl,
      sizeBytes: emailImg.sizeBytes,
    },
  ];

  const db = await getDb();
  const tx = db.transaction(['cases', 'evidence'], 'readwrite');
  await tx.objectStore('cases').put(sampleCase);
  for (const item of sampleEvidence) {
    await tx.objectStore('evidence').put(item);
  }
  await tx.done;

  return { disputeCase: sampleCase, evidence: sampleEvidence };
}
