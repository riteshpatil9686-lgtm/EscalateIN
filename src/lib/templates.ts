import type { BrandEscalation, DisputeCase, EvidenceItem } from '../types';
import { computeCpaSummary, formatINR } from './cpaCalculator';
import { formatIST, formatISTDateOnly, getAnnexureLabel } from './imageUtils';

export type DraftTemplateId = 'level2' | 'level3' | 'nch' | 'affidavit';

export interface GeneratedDraft {
  id: DraftTemplateId;
  shortLabel: string;
  title: string;
  description: string;
  recipientLabel?: string;
  recipientEmail?: string;
  subject?: string;
  body: string;
  portalUrl?: string;
  portalLabel?: string;
}

function valOrPlaceholder(value: string | undefined, placeholder: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : placeholder;
}

function buildChronologicalBullets(
  disputeCase: DisputeCase,
  sortedEvidence: EvidenceItem[]
): string {
  const lines: string[] = [];

  if (disputeCase.purchaseDate) {
    lines.push(
      `• ${formatISTDateOnly(disputeCase.purchaseDate)} — Purchased ${valOrPlaceholder(
        disputeCase.productName,
        'the product/service'
      )} from ${valOrPlaceholder(disputeCase.brandName, 'Opposite Party')} for ${formatINR(
        disputeCase.amountPaid
      )} (Order/ID: ${valOrPlaceholder(disputeCase.orderId, 'N/A')}).`
    );
  }

  if (
    disputeCase.causeOfActionDate &&
    disputeCase.causeOfActionDate !== disputeCase.purchaseDate
  ) {
    lines.push(
      `• ${formatISTDateOnly(disputeCase.causeOfActionDate)} — Defect / deficiency in service first arose.`
    );
  }

  let imageCounter = 0;
  let mediaCounter = 0;
  sortedEvidence.forEach((item) => {
    const mediaType = item.mediaType ?? 'image';
    if (mediaType === 'image') {
      const annex = getAnnexureLabel(imageCounter++);
      lines.push(
        `• ${formatIST(item.timestamp)} — [${item.category}] ${item.note} (${annex})`
      );
    } else {
      mediaCounter++;
      const typeTag = mediaType.toUpperCase();
      const extraParts = [
        item.fileName ? `File: ${item.fileName}` : '',
        item.durationNote ? item.durationNote : '',
        item.cloudLink ? `Link: ${item.cloudLink}` : 'Original preserved & available on request',
      ]
        .filter(Boolean)
        .join(' | ');
      lines.push(
        `• ${formatIST(item.timestamp)} — [${typeTag} — ${item.category}] ${item.note} (Digital Media #${mediaCounter}: ${extraParts})`
      );
    }
  });

  if (lines.length === 0) {
    lines.push('• [Add proof items in the Vault tab to auto-populate your dated timeline.]');
  }

  return lines.join('\n');
}

function getRelevantCpaProvisions(category: DisputeCase['category']): string {
  if (category === 'E-Commerce' || category === 'Fintech/Quick-Commerce') {
    return 'Section 2(11) (Deficiency in Service), Section 2(10) (Defect in Goods), and Section 2(47) (Unfair Trade Practice) of the Consumer Protection Act, 2019, read with the Consumer Protection (E-Commerce) Rules, 2020';
  }
  if (category === 'Electronics/Laptop') {
    return 'Section 2(10) (Defect in Goods), Section 2(11) (Deficiency in Service), and Section 2(47) (Unfair Trade Practice) of the Consumer Protection Act, 2019';
  }
  return 'Section 2(11) (Deficiency in Service) and Section 2(47) (Unfair Trade Practice) of the Consumer Protection Act, 2019';
}

function getCommissionSectionRef(amountPaid: number): string {
  if (amountPaid <= 5_000_000) return 'Section 34 (District Commission)';
  if (amountPaid <= 20_000_000) return 'Section 47 (State Commission)';
  return 'Section 58 (National Commission)';
}

export function generateAllDrafts(
  disputeCase: DisputeCase,
  evidence: EvidenceItem[],
  brand: BrandEscalation | null
): Record<DraftTemplateId, GeneratedDraft> {
  const sortedEvidence = [...evidence].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );
  const imageItems = sortedEvidence.filter((i) => (i.mediaType ?? 'image') === 'image');
  const mediaItems = sortedEvidence.filter((i) => (i.mediaType ?? 'image') !== 'image');
  const summary = computeCpaSummary(disputeCase);

  const brandName = valOrPlaceholder(
    disputeCase.brandName || brand?.brand,
    '[Company / Brand Name]'
  );
  const oppositePartyName = valOrPlaceholder(
    disputeCase.oppositeParty.name || brandName,
    '[Opposite Party Legal Name]'
  );
  const oppositePartyAddress = valOrPlaceholder(
    disputeCase.oppositeParty.registeredAddress,
    '[Opposite Party Registered Office Address]'
  );
  const complainantName = valOrPlaceholder(
    disputeCase.complainant.name,
    '[Your Full Name]'
  );
  const complainantEmail = valOrPlaceholder(
    disputeCase.complainant.email,
    '[Your Email]'
  );
  const complainantPhone = valOrPlaceholder(
    disputeCase.complainant.phone,
    '[Your Phone Number]'
  );
  const complainantCity = valOrPlaceholder(
    disputeCase.complainant.cityState,
    '[Your City, State]'
  );
  const productName = valOrPlaceholder(
    disputeCase.productName,
    '[Product / Service Name]'
  );
  const orderId = valOrPlaceholder(
    disputeCase.orderId,
    '[Order / Invoice / RMA ID]'
  );
  const paidStr = formatINR(disputeCase.amountPaid);
  const compStr = formatINR(disputeCase.compensationClaimed);
  const timeline = buildChronologicalBullets(disputeCase, sortedEvidence);
  const cpaProvisions = getRelevantCpaProvisions(disputeCase.category);
  const issueDesc = valOrPlaceholder(
    disputeCase.issueSummary,
    'Despite full payment and repeated follow-ups with customer support, the defect / service failure remains unresolved without valid justification.'
  );
  const todayFormatted = formatISTDateOnly(new Date().toISOString().slice(0, 10));

  const reliefText =
    disputeCase.compensationClaimed > 0
      ? `1. Immediate full refund of ${paidStr} (or brand-new defect-free replacement with fresh warranty), AND\n2. Compensation of ${compStr} towards mental agony, harassment, and loss of time.`
      : `1. Immediate full refund of ${paidStr} (or brand-new defect-free replacement with fresh warranty).`;

  const annexureParts: string[] = [];
  if (imageItems.length > 0) {
    annexureParts.push(
      `${getAnnexureLabel(0)} to ${getAnnexureLabel(imageItems.length - 1)} (${imageItems.length} documentary screenshots/scans)`
    );
  }
  if (mediaItems.length > 0) {
    annexureParts.push(
      `${mediaItems.length} additional digital media ${mediaItems.length === 1 ? 'file' : 'files'} (PDF/Audio/Video)`
    );
  }
  const annexureRange =
    annexureParts.length > 0
      ? annexureParts.join(' + ')
      : 'supporting documents (to be attached)';

  const customEmail = disputeCase.customOfficerEmail?.trim() || '';

  // 1. Level 2 — Grievance Officer Escalation Email
  const l2Email = brand?.level2.email || customEmail;
  const l2Subject = `Formal Escalation to Grievance Officer — ${brandName} | Order/RMA: ${orderId}`;
  const l2Body = `Dear Grievance Officer,
${oppositePartyName}

Subject: Formal Escalation Regarding Unresolved Consumer Grievance — ${disputeCase.title}

I am writing to formally escalate my unresolved complaint regarding ${productName} (Order / Invoice / RMA ID: ${orderId}), purchased on ${formatISTDateOnly(
    disputeCase.purchaseDate
  )} for ${paidStr}.

1. BRIEF FACTS OF THE GRIEVANCE
${issueDesc}

2. CHRONOLOGY OF EVENTS & EVIDENCE
${timeline}

3. LEGAL POSITION
The continued failure to resolve this issue within a reasonable timeframe constitutes ${cpaProvisions}.

4. RESOLUTION REQUESTED (WITHIN 7 DAYS)
${reliefText}

All documentary proofs (${annexureRange}) have been preserved with timestamps and are attached/available for verification. Kindly acknowledge this grievance with a formal ticket number and provide a concrete resolution within 7 days, failing which I shall be constrained to escalate the matter to your Nodal/Appellate Officer, the National Consumer Helpline (NCH), and the competent Consumer Commission via e-Jagriti.

Sincerely,

${complainantName}
Email: ${complainantEmail}
Phone: ${complainantPhone}
Location: ${complainantCity}
Date: ${todayFormatted}`;

  // 2. Level 3 — Nodal / Appellate Officer Final Pre-Litigation Notice
  const l3Email = brand?.level3.email || brand?.level2.email || customEmail;
  const l3Subject = `FINAL PRE-LITIGATION NOTICE (7-Day Deadline) — ${brandName} | Order/RMA: ${orderId}`;
  const l3Body = `WITHOUT PREJUDICE — FINAL PRE-LITIGATION NOTICE

To,
The Nodal / Appellate Officer,
${oppositePartyName}
${oppositePartyAddress}

Date: ${todayFormatted}
Subject: Final 7-Day Notice Before Filing Complaint on NCH & e-Jagriti — ${disputeCase.title} (ID: ${orderId})

Dear Sir / Madam,

Despite prior complaints to your Customer Support and Grievance Redressal desk, my legitimate consumer grievance concerning ${productName} (Order / Invoice / RMA ID: ${orderId}, Amount Paid: ${paidStr}) remains completely unresolved.

1. SUMMARY OF DEFICIENCY / DEFECT
${issueDesc}

2. CHRONOLOGICAL TIMELINE OF EVIDENCE
${timeline}

3. STATUTORY VIOLATION
Your company's conduct amounts to clear ${cpaProvisions}. Under Section 69 of the Consumer Protection Act, 2019, this claim is well within the statutory 2-year limitation period.

4. FINAL DEMAND (7-DAY DEADLINE)
You are hereby given a final opportunity of seven (7) calendar days from the receipt of this notice to settle the matter by providing:
${reliefText}

5. CONSEQUENCE OF NON-COMPLIANCE
Please take notice that if this dispute is not resolved to my satisfaction within 7 days, I shall proceed without further reference to:
(a) Lodge a formal complaint on the National Consumer Helpline (consumerhelpline.gov.in / 1915); and
(b) File a formal Consumer Complaint before the Hon'ble ${summary.jurisdiction.formalName} via the official e-Jagriti portal (e-jagriti.gov.in) under Section 34(2) territorial jurisdiction at ${complainantCity}, along with my complete indexed Evidence Packet (${annexureRange}), seeking full refund, compensation, and litigation costs.

Treat this communication as a final pre-litigation notice.

Yours faithfully,

${complainantName}
Email: ${complainantEmail}
Phone: ${complainantPhone}
City/State: ${complainantCity}`;

  // 3. NCH (consumerhelpline.gov.in) Concise Grievance Summary
  const nchBody = `CONSUMER GRIEVANCE SUMMARY (FOR NCH — consumerhelpline.gov.in / 1915)

Company / Brand: ${oppositePartyName} (${brandName})
Category: ${disputeCase.category}
Product / Service: ${productName}
Order / Invoice / RMA ID: ${orderId}
Purchase Date: ${formatISTDateOnly(disputeCase.purchaseDate)}
Date Problem Started: ${formatISTDateOnly(disputeCase.causeOfActionDate)}
Amount Paid: ${paidStr}
Compensation / Relief Sought: Full refund of ${paidStr}${
    disputeCase.compensationClaimed > 0
      ? ` + ${compStr} compensation for harassment/delay`
      : ' or immediate defect-free replacement'
  }

Grievance Details:
${issueDesc}

Chronology & Proof Ready (${annexureRange}):
${timeline}

Prior Escalation Attempted:
Escalated up to Level ${disputeCase.currentLevel}${
    disputeCase.lastEscalationDate
      ? ` (last contacted on ${formatISTDateOnly(disputeCase.lastEscalationDate)})`
      : ''
  } with no satisfactory resolution.

Action Requested via NCH:
Kindly intervene and direct ${oppositePartyName} to process an immediate refund/replacement under the Consumer Protection Act, 2019 (Deficiency in Service / Defective Goods / Unfair Trade Practice).

Complainant: ${complainantName} | ${complainantPhone} | ${complainantEmail} | ${complainantCity}`;

  // 4. e-Jagriti Verification Affidavit Template
  const affidavitBody = `BEFORE THE HON'BLE ${summary.jurisdiction.formalName.toUpperCase()}
AT ${complainantCity.toUpperCase()}

CONSUMER COMPLAINT NO. ________ OF ${new Date().getFullYear()}

IN THE MATTER OF:
${complainantName}
Residing at: ${complainantCity}
Email: ${complainantEmail} | Phone: ${complainantPhone}
                                                        ... COMPLAINANT
VERSUS

${oppositePartyName}
${oppositePartyAddress}
                                                        ... OPPOSITE PARTY

------------------------------------------------------------------------
AFFIDAVIT IN SUPPORT OF CONSUMER COMPLAINT (FOR e-JAGRITI FILING)
------------------------------------------------------------------------

I, ${complainantName}, resident of ${complainantCity}, do hereby solemnly affirm and declare on oath as under:

1. That I am the Complainant in the accompanying Consumer Complaint filed under the Consumer Protection Act, 2019, and am fully conversant with the facts and circumstances of the case, and hence competent to swear this Affidavit.

2. That I purchased ${productName} from / manufactured by the Opposite Party (${oppositePartyName}) on ${formatISTDateOnly(
    disputeCase.purchaseDate
  )} vide Order / Invoice / RMA ID: ${orderId} by paying consideration of ${paidStr}.

3. That the Opposite Party has committed ${cpaProvisions} as detailed in the accompanying Complaint and Synopsis: ${issueDesc}

4. That the accompanying Complaint falls within the pecuniary and territorial jurisdiction of this Hon'ble Commission under ${getCommissionSectionRef(
    disputeCase.amountPaid
  )} and Section 34(2)(d) of the Consumer Protection Act, 2019 (Complainant resides at ${complainantCity}; consideration paid being ${paidStr}; statutory fee: ${
    summary.filingFee.displayLabel
  }), and is filed within the 2-year limitation period prescribed under Section 69 of the Act (cause of action having arisen on ${formatISTDateOnly(
    disputeCase.causeOfActionDate
  )}).

5. That the contents of the accompanying Consumer Complaint, Synopsis / List of Dates, and the supporting documentary proofs filed herewith as ${annexureRange} are true and correct to the best of my knowledge, information, and belief, and the electronic screenshots/records and digital media logs are true reproductions of the originals.

DEPONENT
(${complainantName})

VERIFICATION

Verified at ${complainantCity} on this ${todayFormatted}, that the contents of paragraphs 1 to 5 of the above Affidavit are true and correct to the best of my knowledge and belief, no part of it is false, and nothing material has been concealed therefrom.

DEPONENT
(${complainantName})

[Note: Print on applicable non-judicial stamp paper / e-stamp as required in your State, sign before Notary Public / Oath Commissioner, scan as PDF, and upload on e-jagriti.gov.in.]`;

  return {
    level2: {
      id: 'level2',
      shortLabel: 'L2 Grievance',
      title: 'Level 2 — Grievance Officer Escalation Email',
      description: 'Formal escalation email citing CPA 2019 & your dated timeline.',
      recipientLabel: brand ? `${brand.brand} Grievance Officer` : 'Grievance Officer',
      recipientEmail: l2Email,
      subject: l2Subject,
      body: l2Body,
    },
    level3: {
      id: 'level3',
      shortLabel: 'L3 Final Notice',
      title: 'Level 3 — Nodal Officer Final Notice (7-Day Deadline)',
      description: 'Pre-litigation warning before filing on NCH & e-Jagriti.',
      recipientLabel: brand ? `${brand.brand} Nodal / Appellate` : 'Nodal / Appellate Officer',
      recipientEmail: l3Email,
      subject: l3Subject,
      body: l3Body,
    },
    nch: {
      id: 'nch',
      shortLabel: 'NCH Summary',
      title: 'NCH (consumerhelpline.gov.in) Grievance Summary',
      description: 'Concise summary formatted to paste into the NCH portal or WhatsApp.',
      body: nchBody,
      portalUrl: 'https://consumerhelpline.gov.in/',
      portalLabel: 'Open NCH Portal',
    },
    affidavit: {
      id: 'affidavit',
      shortLabel: 'Affidavit',
      title: 'e-Jagriti Verification Affidavit Template',
      description: 'Ready to copy, print on stamp paper, attest, and upload to e-Jagriti.',
      body: affidavitBody,
      portalUrl: 'https://e-jagriti.gov.in/',
      portalLabel: 'Open e-Jagriti',
    },
  };
}

export function buildMailtoHref(
  to: string,
  subject: string,
  body: string
): string {
  const safeTo = encodeURIComponent(to.trim()).replace(/%40/g, '@');
  const params = new URLSearchParams();
  if (subject.trim()) params.set('subject', subject.trim());
  const trimmedBody =
    body.length > 1800
      ? `${body.slice(0, 1750)}\n\n[Note: Full draft copied to clipboard if truncated by email client.]`
      : body;
  params.set('body', trimmedBody);
  return `mailto:${safeTo}?${params.toString().replace(/\+/g, '%20')}`;
}
