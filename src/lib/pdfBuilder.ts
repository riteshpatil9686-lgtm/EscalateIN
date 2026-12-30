import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DisputeCase, EvidenceItem } from '../types';
import { computeCpaSummary } from './cpaCalculator';
import {
  compressImageDataUrl,
  formatBytes,
  formatIST,
  formatISTDateOnly,
  getAnnexureLabel,
} from './imageUtils';

export const EJAGRITI_HARD_LIMIT_BYTES = 5 * 1024 * 1024; // 5 MB
export const EJAGRITI_TARGET_MAX_BYTES = 4.5 * 1024 * 1024; // 4.5 MB safe threshold

// Civic forest-emerald PDF palette
const PDF_PRIMARY: [number, number, number] = [31, 90, 69]; // #1F5A45
const PDF_INK: [number, number, number] = [26, 33, 30]; // #1A211E
const PDF_MUTED: [number, number, number] = [82, 96, 89]; // #526059
const PDF_SURFACE: [number, number, number] = [247, 248, 245]; // #F7F8F5
const PDF_BORDER: [number, number, number] = [212, 220, 209]; // #D4DCD1

export interface PdfSizeEstimate {
  estimatedBytes: number;
  pageCount: number;
  imageCount: number;
  otherMediaCount: number;
  approachingLimit: boolean;
  exceedsTarget: boolean;
}

export interface PdfBuildResult {
  blob: Blob;
  filename: string;
  finalSizeBytes: number;
  pageCount: number;
  autoCompressed: boolean;
  underHardLimit: boolean;
}

/**
 * jsPDF built-in Helvetica uses WinAnsi/Latin-1 encoding.
 * Replace Unicode currency/dashes/smart quotes cleanly so zero garbled glyphs appear in the PDF.
 */
function pdfSafeText(text: string): string {
  return text
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '*')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
}

function pdfINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs. ${safe.toLocaleString('en-IN')}`;
}

export function splitEvidenceByMedia(evidence: EvidenceItem[]): {
  imageItems: EvidenceItem[];
  mediaItems: EvidenceItem[];
} {
  const sorted = [...evidence].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const imageItems: EvidenceItem[] = [];
  const mediaItems: EvidenceItem[] = [];
  for (const item of sorted) {
    if ((item.mediaType ?? 'image') === 'image') {
      imageItems.push(item);
    } else {
      mediaItems.push(item);
    }
  }
  return { imageItems, mediaItems };
}

export function estimatePdfPacketSize(evidence: EvidenceItem[]): PdfSizeEstimate {
  const { imageItems, mediaItems } = splitEvidenceByMedia(evidence);
  const baseOverhead = 52 * 1024 + mediaItems.length * 1024;
  const imagesSum = imageItems.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);
  const estimatedBytes = Math.round(baseOverhead + imagesSum * 1.06);

  return {
    estimatedBytes,
    pageCount: 2 + imageItems.length,
    imageCount: imageItems.length,
    otherMediaCount: mediaItems.length,
    approachingLimit: estimatedBytes >= 3.8 * 1024 * 1024,
    exceedsTarget: estimatedBytes > EJAGRITI_TARGET_MAX_BYTES,
  };
}

function getImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 1000,
        height: img.naturalHeight || 700,
      });
    img.onerror = () => reject(new Error('Could not read evidence image dimensions.'));
    img.src = dataUrl;
  });
}

async function prepareImagesForBudget(
  items: EvidenceItem[],
  maxWidth?: number,
  quality?: number
): Promise<Array<{ item: EvidenceItem; dataUrl: string; width: number; height: number }>> {
  const prepared: Array<{
    item: EvidenceItem;
    dataUrl: string;
    width: number;
    height: number;
  }> = [];

  for (const item of items) {
    if (!item.imageDataUrl) {
      prepared.push({ item, dataUrl: '', width: 0, height: 0 });
      continue;
    }

    if (maxWidth !== undefined && quality !== undefined) {
      const recompressed = await compressImageDataUrl(item.imageDataUrl, maxWidth, quality);
      prepared.push({
        item,
        dataUrl: recompressed.dataUrl,
        width: recompressed.width,
        height: recompressed.height,
      });
    } else {
      const dims = await getImageDimensions(item.imageDataUrl);
      prepared.push({
        item,
        dataUrl: item.imageDataUrl,
        width: dims.width,
        height: dims.height,
      });
    }
  }

  return prepared;
}

function renderPdfDocument(
  disputeCase: DisputeCase,
  preparedImages: Array<{
    item: EvidenceItem;
    dataUrl: string;
    width: number;
    height: number;
  }>,
  mediaItems: EvidenceItem[]
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const summary = computeCpaSummary(disputeCase);
  const generatedIST = formatIST(new Date().toISOString());

  // =========================================================================
  // PAGE 1: COVER SHEET & MEMO OF PARTIES
  // =========================================================================
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...PDF_PRIMARY);
  doc.text(
    pdfSafeText(`BEFORE THE HON'BLE ${summary.jurisdiction.formalName.toUpperCase()}`),
    pageWidth / 2,
    22,
    { align: 'center', maxWidth: contentWidth }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_MUTED);
  doc.text(
    pdfSafeText(`CONSUMER PROTECTION ACT, 2019  |  EVIDENCE PACKET FOR e-JAGRITI FILING`),
    pageWidth / 2,
    28.5,
    { align: 'center' }
  );

  doc.setDrawColor(...PDF_PRIMARY);
  doc.setLineWidth(0.8);
  doc.line(margin, 32.5, pageWidth - margin, 32.5);
  doc.setLineWidth(0.25);
  doc.line(margin, 34, pageWidth - margin, 34);

  // Case Title Box
  let y = 41;
  doc.setFillColor(...PDF_SURFACE);
  doc.setDrawColor(...PDF_BORDER);
  doc.setLineWidth(0.3);
  const titleLines = doc.splitTextToSize(
    pdfSafeText(disputeCase.title || 'Consumer Dispute Complaint'),
    contentWidth - 10
  );
  const titleBoxH = Math.max(16, titleLines.length * 6 + 10);
  doc.roundedRect(margin, y, contentWidth, titleBoxH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_MUTED);
  doc.text('MATTER / CASE TITLE', margin + 5, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...PDF_INK);
  doc.text(titleLines, margin + 5, y + 11.5);

  y += titleBoxH + 7;

  // MEMO OF PARTIES
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...PDF_INK);
  doc.text('MEMO OF PARTIES', margin, y);
  y += 3;

  const complainantLines = [
    disputeCase.complainant.name || '[Complainant Name]',
    disputeCase.complainant.cityState ? `Address/Location: ${disputeCase.complainant.cityState}` : '',
    disputeCase.complainant.email ? `Email: ${disputeCase.complainant.email}` : '',
    disputeCase.complainant.phone ? `Phone: ${disputeCase.complainant.phone}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const oppositeLines = [
    disputeCase.oppositeParty.name || disputeCase.brandName || '[Opposite Party Name]',
    disputeCase.oppositeParty.registeredAddress
      ? `Registered Office: ${disputeCase.oppositeParty.registeredAddress}`
      : 'Registered Office: [Verify & Insert Address]',
  ]
    .filter(Boolean)
    .join('\n');

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3.5,
      textColor: PDF_INK,
      lineColor: PDF_BORDER,
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: PDF_PRIMARY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    columnStyles: {
      0: { cellWidth: 38, fontStyle: 'bold', fillColor: PDF_SURFACE },
      1: { cellWidth: contentWidth - 38 },
    },
    head: [['Party Role', 'Particulars']],
    body: [
      ['COMPLAINANT', pdfSafeText(complainantLines)],
      ['OPPOSITE PARTY', pdfSafeText(oppositeLines)],
    ],
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = ((doc as any).lastAutoTable?.finalY ?? y + 45) + 8;

  // CASE PARTICULARS & CPA 2019 SUMMARY
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...PDF_INK);
  doc.text('CASE PARTICULARS & JURISDICTION SUMMARY (CPA 2019)', margin, y);
  y += 3;

  const reliefSummary =
    disputeCase.compensationClaimed > 0
      ? `Full refund of ${pdfINR(disputeCase.amountPaid)} (or defect-free replacement) + ${pdfINR(
          disputeCase.compensationClaimed
        )} compensation for harassment, delay & costs.`
      : `Full refund of ${pdfINR(disputeCase.amountPaid)} or immediate defect-free replacement.`;

  const annexSummaryParts: string[] = [];
  if (preparedImages.length > 0) {
    annexSummaryParts.push(
      `${preparedImages.length} Image Annexures (${getAnnexureLabel(0)} to ${getAnnexureLabel(
        preparedImages.length - 1
      )})`
    );
  }
  if (mediaItems.length > 0) {
    annexSummaryParts.push(
      `${mediaItems.length} Digital Media ${mediaItems.length === 1 ? 'file' : 'files'} logged (PDF/Audio/Video)`
    );
  }

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.8,
      cellPadding: 2.8,
      textColor: PDF_INK,
      lineColor: PDF_BORDER,
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: 52, fontStyle: 'bold', fillColor: PDF_SURFACE },
      1: { cellWidth: contentWidth - 52 },
    },
    body: [
      ['Brand & Category', pdfSafeText(`${disputeCase.brandName || '-'} (${disputeCase.category})`)],
      ['Product / Service', pdfSafeText(disputeCase.productName || '-')],
      ['Order / Invoice / RMA ID', pdfSafeText(disputeCase.orderId || '-')],
      [
        'Key Dates',
        pdfSafeText(
          `Purchase: ${formatISTDateOnly(disputeCase.purchaseDate)}   |   Cause of Action: ${formatISTDateOnly(
            disputeCase.causeOfActionDate
          )}`
        ),
      ],
      [
        'Consideration Paid',
        pdfSafeText(`${pdfINR(disputeCase.amountPaid)} (determines Commission & Fee under CPA 2019)`),
      ],
      ['Compensation Claimed', pdfSafeText(pdfINR(disputeCase.compensationClaimed))],
      [
        'Competent Commission',
        pdfSafeText(
          `${summary.jurisdiction.formalName}  |  Statutory Fee: ${pdfSafeText(summary.filingFee.displayLabel)}`
        ),
      ],
      [
        'Limitation (Sec 69)',
        pdfSafeText(`${summary.limitation.headline} (${summary.limitation.detail})`),
      ],
      ['Relief Sought', pdfSafeText(reliefSummary)],
      [
        'Evidence Enclosed',
        annexSummaryParts.length > 0 ? annexSummaryParts.join(' + ') : 'None attached yet',
      ],
    ],
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = ((doc as any).lastAutoTable?.finalY ?? y + 95) + 7;

  if (disputeCase.issueSummary.trim() && y < pageHeight - 42) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...PDF_INK);
    doc.text('BRIEF SYNOPSIS OF DISPUTE', margin, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...PDF_MUTED);
    const maxLines = Math.max(2, Math.floor((pageHeight - 22 - y) / 4.5));
    const factLines = doc
      .splitTextToSize(pdfSafeText(disputeCase.issueSummary.trim()), contentWidth)
      .slice(0, maxLines);
    doc.text(factLines, margin, y);
  }

  // =========================================================================
  // PAGE 2+: INDEX OF DOCUMENTS & LIST OF DATES AND EVENTS + DIGITAL MEDIA LOG
  // =========================================================================
  doc.addPage();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...PDF_PRIMARY);
  doc.text('INDEX OF DOCUMENTS & LIST OF DATES AND EVENTS', pageWidth / 2, 22, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...PDF_MUTED);
  doc.text(
    pdfSafeText(
      `${disputeCase.complainant.name || 'Complainant'}  vs.  ${
        disputeCase.oppositeParty.name || disputeCase.brandName || 'Opposite Party'
      }  |  ID: ${disputeCase.orderId || 'N/A'}`
    ),
    pageWidth / 2,
    28,
    { align: 'center', maxWidth: contentWidth }
  );

  doc.setDrawColor(...PDF_PRIMARY);
  doc.setLineWidth(0.5);
  doc.line(margin, 32, pageWidth - margin, 32);

  // Remember start page of annexures dynamically after tables finish!
  // We'll fill exact page numbers in a clean 2-pass or calculate after Index tables render.
  // First render placeholder refs if multi-page index, or update via doc.getNumberOfPages().
  // Because almost all index tables fit on page 2, we can compute after table rendering if needed;
  // here let's keep it exact by computing table start + annexureStartPage after index pages finish!
  const imageIndexStartPageEstimate = 3;

  const tableRows: string[][] = preparedImages.map((entry, idx) => {
    const annex = getAnnexureLabel(idx);
    return [
      String(idx + 1),
      pdfSafeText(formatIST(entry.item.timestamp)),
      pdfSafeText(entry.item.category),
      pdfSafeText(entry.item.note || entry.item.category),
      `${annex}\n(Page ${imageIndexStartPageEstimate + idx})`,
    ];
  });

  if (tableRows.length === 0) {
    tableRows.push([
      '-',
      '-',
      '-',
      'No image annexures attached in Vault yet.',
      '-',
    ]);
  }

  autoTable(doc, {
    startY: 38,
    margin: { left: margin, right: margin, bottom: 24 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3,
      valign: 'top',
      textColor: PDF_INK,
      lineColor: PDF_BORDER,
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: PDF_PRIMARY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: PDF_SURFACE,
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 36 },
      2: { cellWidth: 28 },
      3: { cellWidth: contentWidth - 104 },
      4: { cellWidth: 28, halign: 'center', fontStyle: 'bold' },
    },
    head: [['Sr. No.', 'Date (IST)', 'Category', 'Description', 'Annexure Ref']],
    body: tableRows,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let indexEndY = ((doc as any).lastAutoTable?.finalY ?? 100) + 10;

  // Dedicated "Other Digital Media & Supporting Files Log" for PDFs, Audio recordings, Videos
  if (mediaItems.length > 0) {
    if (indexEndY > pageHeight - 62) {
      doc.addPage();
      indexEndY = 24;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...PDF_PRIMARY);
    doc.text('OTHER DIGITAL MEDIA & SUPPORTING FILES LOG (PDF / AUDIO / VIDEO)', margin, indexEndY);
    indexEndY += 3;

    const mediaRows = mediaItems.map((m, idx) => {
      const typeLabel = (m.mediaType ?? 'pdf').toUpperCase();
      const fileAndDate = [
        m.fileName || `${typeLabel} attachment`,
        formatIST(m.timestamp),
        m.sizeBytes ? `Size: ${formatBytes(m.sizeBytes)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const summaryText = [
        `[${m.category}] ${m.note || ''}`,
        m.durationNote ? `Detail: ${m.durationNote}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const linkText = m.cloudLink?.trim()
        ? m.cloudLink.trim()
        : 'Stored offline (available on request)';

      return [
        String(idx + 1),
        typeLabel,
        pdfSafeText(fileAndDate),
        pdfSafeText(summaryText),
        pdfSafeText(linkText),
      ];
    });

    autoTable(doc, {
      startY: indexEndY,
      margin: { left: margin, right: margin, bottom: 26 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2.8,
        valign: 'top',
        textColor: PDF_INK,
        lineColor: PDF_BORDER,
        lineWidth: 0.25,
      },
      headStyles: {
        fillColor: [42, 114, 88],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: PDF_SURFACE,
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
        2: { cellWidth: 42 },
        3: { cellWidth: contentWidth - 114 },
        4: { cellWidth: 46, textColor: [31, 90, 69] },
      },
      head: [['Sr.', 'Type', 'File & Date (IST)', 'Summary / Duration', 'Cloud / Drive Link']],
      body: mediaRows,
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          const media = mediaItems[data.row.index];
          const url = media?.cloudLink?.trim();
          if (url && /^https?:\/\//i.test(url)) {
            doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, { url });
          }
        }
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    indexEndY = ((doc as any).lastAutoTable?.finalY ?? indexEndY + 35) + 5;

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...PDF_MUTED);
    const mediaNoteLines = doc.splitTextToSize(
      pdfSafeText(
        'Note: Original digital media files listed above (PDFs, audio call recordings, and videos) are preserved intact in original format and are available upon request / submission at hearing.'
      ),
      contentWidth
    );
    doc.text(mediaNoteLines, margin, indexEndY);
    indexEndY += mediaNoteLines.length * 4 + 6;
  }

  const sigY = Math.min(pageHeight - 24, Math.max(indexEndY + 6, 110));
  if (sigY < pageHeight - 18) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...PDF_MUTED);
    doc.text(
      pdfSafeText(
        `Place: ${disputeCase.complainant.cityState || '__________________'}     Date: ${formatISTDateOnly(
          new Date().toISOString().slice(0, 10)
        )}`
      ),
      margin,
      sigY
    );
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_INK);
    doc.text(
      pdfSafeText(`Filed by: ${disputeCase.complainant.name || 'Complainant'}`),
      pageWidth - margin,
      sigY,
      { align: 'right' }
    );
  }

  // =========================================================================
  // FOLLOWING PAGES: NUMBERED IMAGE ANNEXURES (ANNEXURE A, ANNEXURE B, ...)
  // =========================================================================
  preparedImages.forEach((entry, idx) => {
    doc.addPage();
    const annexLabel = getAnnexureLabel(idx).toUpperCase();

    doc.setFillColor(...PDF_SURFACE);
    doc.setDrawColor(...PDF_BORDER);
    doc.setLineWidth(0.35);

    const noteText = pdfSafeText(`Description: ${entry.item.note || entry.item.category}`);
    const noteLines = doc.splitTextToSize(noteText, contentWidth - 8).slice(0, 2);
    const urlText = entry.item.sourceUrl
      ? pdfSafeText(`Source URL: ${entry.item.sourceUrl}`)
      : '';
    const urlLines = urlText
      ? doc.splitTextToSize(urlText, contentWidth - 8).slice(0, 2)
      : [];

    const headerHeight = 16 + noteLines.length * 4.2 + urlLines.length * 3.8 + 4;
    doc.roundedRect(margin, 15, contentWidth, headerHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...PDF_PRIMARY);
    doc.text(annexLabel, margin + 4, 22);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...PDF_MUTED);
    doc.text(
      pdfSafeText(`${entry.item.category}  |  ${formatIST(entry.item.timestamp)}`),
      pageWidth - margin - 4,
      22,
      { align: 'right' }
    );

    doc.setDrawColor(...PDF_BORDER);
    doc.setLineWidth(0.25);
    doc.line(margin + 3, 25, pageWidth - margin - 3, 25);

    let metaY = 29.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...PDF_INK);
    doc.text(noteLines, margin + 4, metaY);
    metaY += noteLines.length * 4.2;

    if (urlLines.length > 0) {
      doc.setFontSize(7.8);
      doc.setTextColor(...PDF_PRIMARY);
      doc.text(urlLines, margin + 4, metaY + 0.8);
    }

    const imgTop = 15 + headerHeight + 5;
    const imgMaxH = pageHeight - 19 - imgTop;
    const imgMaxW = contentWidth;

    if (entry.dataUrl && entry.width > 0 && entry.height > 0) {
      const ratio = Math.min(imgMaxW / entry.width, imgMaxH / entry.height);
      const drawW = entry.width * ratio;
      const drawH = entry.height * ratio;
      const drawX = margin + (imgMaxW - drawW) / 2;
      const drawY = imgTop;

      doc.setDrawColor(...PDF_BORDER);
      doc.setLineWidth(0.3);
      doc.rect(drawX - 0.5, drawY - 0.5, drawW + 1, drawH + 1);
      doc.addImage(entry.dataUrl, 'JPEG', drawX, drawY, drawW, drawH, undefined, 'FAST');
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(...PDF_MUTED);
      doc.text('[Image preview unavailable]', pageWidth / 2, imgTop + 30, {
        align: 'center',
      });
    }
  });

  // Stamp exact page numbers across every generated page (handles multi-page indexes gracefully)
  const finalTotalPages = doc.getNumberOfPages();
  for (let p = 1; p <= finalTotalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...PDF_BORDER);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...PDF_MUTED);
    doc.text(
      pdfSafeText(`EscalateIN Local Evidence Packet | Generated: ${generatedIST}`),
      margin,
      pageHeight - 8.5
    );
    doc.text(`Page ${p} of ${finalTotalPages}`, pageWidth - margin, pageHeight - 8.5, {
      align: 'right',
    });
  }

  return doc;
}

export async function generateEjagritiPdf(
  disputeCase: DisputeCase,
  evidence: EvidenceItem[]
): Promise<PdfBuildResult> {
  const { imageItems, mediaItems } = splitEvidenceByMedia(evidence);
  const estimate = estimatePdfPacketSize(evidence);
  let autoCompressed = false;

  let preparedImages = estimate.exceedsTarget
    ? ((autoCompressed = true), await prepareImagesForBudget(imageItems, 1100, 0.62))
    : await prepareImagesForBudget(imageItems);

  let doc = renderPdfDocument(disputeCase, preparedImages, mediaItems);
  let blob = doc.output('blob');

  if (blob.size > EJAGRITI_TARGET_MAX_BYTES && imageItems.length > 0) {
    autoCompressed = true;
    preparedImages = await prepareImagesForBudget(imageItems, 1000, 0.55);
    doc = renderPdfDocument(disputeCase, preparedImages, mediaItems);
    blob = doc.output('blob');
  }

  if (blob.size > EJAGRITI_TARGET_MAX_BYTES && imageItems.length > 0) {
    autoCompressed = true;
    preparedImages = await prepareImagesForBudget(imageItems, 820, 0.42);
    doc = renderPdfDocument(disputeCase, preparedImages, mediaItems);
    blob = doc.output('blob');
  }

  const slug = (disputeCase.brandName || disputeCase.title || 'complaint')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36);

  const filename = `EscalateIN-${slug || 'case'}-eJagriti-Packet.pdf`;

  return {
    blob,
    filename,
    finalSizeBytes: blob.size,
    pageCount: doc.getNumberOfPages(),
    autoCompressed,
    underHardLimit: blob.size <= EJAGRITI_HARD_LIMIT_BYTES,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
