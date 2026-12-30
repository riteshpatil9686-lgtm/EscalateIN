import type { DisputeCase, EscalationLevel } from '../types';

export interface JurisdictionResult {
  shortName: string;
  formalName: string;
  tierLabel: string;
  slabDescription: string;
}

export interface FilingFeeResult {
  feeINR: number;
  isFree: boolean;
  displayLabel: string;
  slabNote: string;
}

export interface LimitationResult {
  status: 'unset' | 'ok' | 'urgent' | 'expired';
  daysRemaining: number | null;
  deadlineIso: string | null;
  headline: string;
  detail: string;
}

export interface SlaStatusResult {
  status: 'unset' | 'ok' | 'overdue' | 'govt';
  daysElapsed: number | null;
  thresholdLabel: string;
  headline: string;
  recommendedAction: string;
}

export interface CpaSummary {
  jurisdiction: JurisdictionResult;
  filingFee: FilingFeeResult;
  limitation: LimitationResult;
  sla: SlaStatusResult;
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

/**
 * CPA 2019 Pecuniary Jurisdiction (Consumer Protection Jurisdiction Rules, 2021):
 * Strictly determined by the value of goods/services PAID as consideration
 * (NOT the extra compensation claimed).
 */
export function calculateJurisdiction(amountPaid: number): JurisdictionResult {
  const paid = Number.isFinite(amountPaid) ? Math.max(0, amountPaid) : 0;

  if (paid <= 5_000_000) {
    return {
      shortName: 'District Consumer Commission',
      formalName: 'District Consumer Disputes Redressal Commission',
      tierLabel: 'District Level',
      slabDescription: 'For amount paid up to ₹50,00,000',
    };
  }

  if (paid <= 20_000_000) {
    return {
      shortName: 'State Consumer Commission',
      formalName: 'State Consumer Disputes Redressal Commission',
      tierLabel: 'State Level',
      slabDescription: 'For amount paid from ₹50,00,001 to ₹2,00,00,000',
    };
  }

  return {
    shortName: 'National Commission (NCDRC)',
    formalName: 'National Consumer Disputes Redressal Commission (NCDRC)',
    tierLabel: 'National Level',
    slabDescription: 'For amount paid above ₹2,00,00,000',
  };
}

/**
 * CPA 2019 Statutory Filing Fee Slabs (Rule 7, Consumer Protection Rules, 2020):
 * Highlighting ₹0 (Free) up to ₹5,00,000 paid.
 */
export function calculateFilingFee(amountPaid: number): FilingFeeResult {
  const paid = Number.isFinite(amountPaid) ? Math.max(0, amountPaid) : 0;

  if (paid <= 500_000) {
    return {
      feeINR: 0,
      isFree: true,
      displayLabel: '₹0 — Free',
      slabNote: 'No fee for paid value up to ₹5,00,000',
    };
  }
  if (paid <= 1_000_000) {
    return {
      feeINR: 200,
      isFree: false,
      displayLabel: '₹200',
      slabNote: 'Slab: ₹5,00,001 – ₹10,00,000 paid',
    };
  }
  if (paid <= 2_000_000) {
    return {
      feeINR: 400,
      isFree: false,
      displayLabel: '₹400',
      slabNote: 'Slab: ₹10,00,001 – ₹20,00,000 paid',
    };
  }
  if (paid <= 5_000_000) {
    return {
      feeINR: 1000,
      isFree: false,
      displayLabel: '₹1,000',
      slabNote: 'Slab: ₹20,00,001 – ₹50,00,000 paid',
    };
  }
  if (paid <= 10_000_000) {
    return {
      feeINR: 2000,
      isFree: false,
      displayLabel: '₹2,000',
      slabNote: 'Slab: ₹50,00,001 – ₹1,00,00,000 paid',
    };
  }
  if (paid <= 20_000_000) {
    return {
      feeINR: 2500,
      isFree: false,
      displayLabel: '₹2,500',
      slabNote: 'Slab: ₹1,00,00,001 – ₹2,00,00,000 paid',
    };
  }
  if (paid <= 40_000_000) {
    return {
      feeINR: 3000,
      isFree: false,
      displayLabel: '₹3,000',
      slabNote: 'Slab: ₹2,00,00,001 – ₹4,00,00,000 paid',
    };
  }
  if (paid <= 60_000_000) {
    return {
      feeINR: 4000,
      isFree: false,
      displayLabel: '₹4,000',
      slabNote: 'Slab: ₹4,00,00,001 – ₹6,00,00,000 paid',
    };
  }
  if (paid <= 80_000_000) {
    return {
      feeINR: 5000,
      isFree: false,
      displayLabel: '₹5,000',
      slabNote: 'Slab: ₹6,00,00,001 – ₹8,00,00,000 paid',
    };
  }
  if (paid <= 100_000_000) {
    return {
      feeINR: 6000,
      isFree: false,
      displayLabel: '₹6,000',
      slabNote: 'Slab: ₹8,00,00,001 – ₹10,00,00,000 paid',
    };
  }

  return {
    feeINR: 7500,
    isFree: false,
    displayLabel: '₹7,500',
    slabNote: 'Slab: Above ₹10,00,00,000 paid',
  };
}

function parseYmdToLocalMidnight(ymd: string): Date | null {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

function getTodayLocalMidnight(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Section 69, Consumer Protection Act, 2019:
 * A consumer complaint must be filed within 2 years from the date the cause of action arose.
 */
export function calculateLimitation(causeOfActionDate: string): LimitationResult {
  const start = parseYmdToLocalMidnight(causeOfActionDate);
  if (!start) {
    return {
      status: 'unset',
      daysRemaining: null,
      deadlineIso: null,
      headline: 'Set problem start date',
      detail: 'Add when the issue started to track your 2-year legal filing window.',
    };
  }

  const deadline = new Date(start.getFullYear() + 2, start.getMonth(), start.getDate());
  const today = getTodayLocalMidnight();
  const diffDays = Math.ceil((deadline.getTime() - today.getTime()) / 86_400_000);

  const deadlineYmd = `${deadline.getFullYear()}-${String(deadline.getMonth() + 1).padStart(2, '0')}-${String(deadline.getDate()).padStart(2, '0')}`;

  if (diffDays < 0) {
    return {
      status: 'expired',
      daysRemaining: diffDays,
      deadlineIso: deadlineYmd,
      headline: `Expired ${Math.abs(diffDays)} days ago`,
      detail: '2-year limit passed (Sec 69). Filing now requires a written condonation-of-delay request.',
    };
  }

  if (diffDays <= 60) {
    return {
      status: 'urgent',
      daysRemaining: diffDays,
      deadlineIso: deadlineYmd,
      headline: `${diffDays} days left`,
      detail: `File on e-Jagriti before ${deadlineYmd} to stay within the 2-year window.`,
    };
  }

  return {
    status: 'ok',
    daysRemaining: diffDays,
    deadlineIso: deadlineYmd,
    headline: `${diffDays} days left`,
    detail: `Safe to file until ${deadlineYmd} (2-year limit under Sec 69).`,
  };
}

export const ESCALATION_LEVEL_LABELS: Record<EscalationLevel, string> = {
  1: 'Level 1 — Customer Support',
  2: 'Level 2 — Grievance Officer',
  3: 'Level 3 — Nodal / Appellate Officer',
  4: 'Level 4 — NCH / e-Jagriti',
};

/**
 * SLA Escalation Reminder:
 * - Level 1: Flag when >48 hours (>=2 days) without resolution
 * - Level 2: Flag when >7 days without resolution
 * - Level 3: Flag when >7 days without resolution (time to file NCH / e-Jagriti)
 * - Level 4: Track active filing age
 */
export function calculateSlaStatus(
  currentLevel: EscalationLevel,
  lastEscalationDate: string
): SlaStatusResult {
  const lastDate = parseYmdToLocalMidnight(lastEscalationDate);
  if (!lastDate) {
    return {
      status: 'unset',
      daysElapsed: null,
      thresholdLabel: currentLevel === 1 ? '48 hrs wait' : '7 days wait',
      headline: 'No follow-up date set',
      recommendedAction:
        currentLevel === 1
          ? 'Log the date you contacted Customer Support to track the 48-hour SLA.'
          : 'Log your last escalation email date so we can alert you when to move up.',
    };
  }

  const today = getTodayLocalMidnight();
  const daysElapsed = Math.max(0, Math.floor((today.getTime() - lastDate.getTime()) / 86_400_000));

  if (currentLevel === 1) {
    const overdue = daysElapsed >= 2;
    return {
      status: overdue ? 'overdue' : 'ok',
      daysElapsed,
      thresholdLabel: '48h SLA',
      headline: overdue
        ? `${daysElapsed} days waited — Ready for Level 2`
        : `${daysElapsed} day${daysElapsed === 1 ? '' : 's'} waited (within 48 hrs)`,
      recommendedAction: overdue
        ? 'Support has passed the 48-hour mark. Escalate to the brand Grievance Officer now.'
        : 'Give Customer Support up to 48 hours, then escalate to Level 2 if unresolved.',
    };
  }

  if (currentLevel === 2) {
    const overdue = daysElapsed >= 7;
    return {
      status: overdue ? 'overdue' : 'ok',
      daysElapsed,
      thresholdLabel: '7-day SLA',
      headline: overdue
        ? `${daysElapsed} days waited — Ready for Level 3`
        : `${daysElapsed} day${daysElapsed === 1 ? '' : 's'} waited (of 7 days)`,
      recommendedAction: overdue
        ? 'Over 7 days since Level 2 escalation. Send the Final Notice to the Nodal / Appellate Officer.'
        : 'Wait up to 7 days for the Grievance Officer, then escalate to Level 3.',
    };
  }

  if (currentLevel === 3) {
    const overdue = daysElapsed >= 7;
    return {
      status: overdue ? 'overdue' : 'ok',
      daysElapsed,
      thresholdLabel: '7-day Final Notice',
      headline: overdue
        ? `${daysElapsed} days waited — File on NCH / e-Jagriti`
        : `${daysElapsed} day${daysElapsed === 1 ? '' : 's'} waited (of 7 days)`,
      recommendedAction: overdue
        ? 'Final notice window has elapsed. Export your PDF packet and file on NCH / e-Jagriti.'
        : 'Allow 7 days on your final notice, then submit your PDF packet on e-Jagriti.',
    };
  }

  return {
    status: 'govt',
    daysElapsed,
    thresholdLabel: 'Active Filing',
    headline: `Filed ${daysElapsed} day${daysElapsed === 1 ? '' : 's'} ago`,
    recommendedAction: 'Keep saving any brand replies or portal updates into your Proof Vault.',
  };
}

export function computeCpaSummary(disputeCase: DisputeCase): CpaSummary {
  return {
    jurisdiction: calculateJurisdiction(disputeCase.amountPaid),
    filingFee: calculateFilingFee(disputeCase.amountPaid),
    limitation: calculateLimitation(disputeCase.causeOfActionDate),
    sla: calculateSlaStatus(disputeCase.currentLevel, disputeCase.lastEscalationDate),
  };
}
