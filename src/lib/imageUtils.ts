export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64 = dataUrl.slice(commaIdx + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatIST(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;

  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);

  return `${formatted} IST`;
}

export function formatISTDateOnly(dateInput: string): string {
  if (!dateInput) return '—';
  const date = dateInput.length === 10 ? new Date(`${dateInput}T00:00:00+05:30`) : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput;

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getAnnexureLabel(index: number): string {
  // 0 -> Annexure A, 25 -> Annexure Z, 26 -> Annexure AA
  let n = index;
  let letters = '';
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `Annexure ${letters}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image data.'));
    img.src = src;
  });
}

export async function compressImageDataUrl(
  dataUrl: string,
  maxWidth = 1400,
  quality = 0.78
): Promise<{ dataUrl: string; sizeBytes: number; width: number; height: number }> {
  const img = await loadImage(dataUrl);
  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  // Fill white background before drawing JPEG (handles transparent PNG screenshots cleanly)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const compressedUrl = canvas.toDataURL('image/jpeg', quality);
  return {
    dataUrl: compressedUrl,
    sizeBytes: estimateDataUrlBytes(compressedUrl),
    width: targetWidth,
    height: targetHeight,
  };
}

export async function readFileAsCompressedJpeg(
  file: File,
  maxWidth = 1400,
  quality = 0.78
): Promise<{ dataUrl: string; sizeBytes: number }> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error(`Could not read file "${file.name}".`));
    reader.readAsDataURL(file);
  });

  const result = await compressImageDataUrl(rawDataUrl, maxWidth, quality);
  return { dataUrl: result.dataUrl, sizeBytes: result.sizeBytes };
}

/**
 * Generates clean, lightweight sample proof images locally via Canvas
 * for the 1-click "Load Sample Case" onboarding experience.
 */
export function createSampleProofImage(
  kind: 'invoice' | 'jobsheet' | 'email'
): { dataUrl: string; sizeBytes: number } {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: '', sizeBytes: 0 };
  }

  // Page backdrop
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 960, 600);

  // Card
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.fillRect(48, 36, 864, 528);
  ctx.strokeRect(48, 36, 864, 528);

  // Header bar
  const headerColors = {
    invoice: '#1d4ed8',
    jobsheet: '#b45309',
    email: '#0f766e',
  };
  ctx.fillStyle = headerColors[kind];
  ctx.fillRect(48, 36, 864, 72);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  const titles = {
    invoice: 'TAX INVOICE — SAMPLE PURCHASE RECORD',
    jobsheet: 'AUTHORIZED SERVICE CENTRE — JOB SHEET / RMA',
    email: 'SUPPORT ESCALATION THREAD — TICKET #ASU-2026-88412',
  };
  ctx.fillText(titles[kind], 76, 80);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px sans-serif';
  const linesByKind: Record<typeof kind, string[]> = {
    invoice: [
      'Order ID: OD-408-9921450-3312',
      'Product: ASUS Zenbook 14 OLED (UX3405MA) — 16GB / 1TB SSD',
      'Invoice Date: 12 Jan 2026   |   Seller: Authorized Retail Partner, Bengaluru',
      'Buyer: Aarav Sharma, Indiranagar, Bengaluru, Karnataka',
      '--------------------------------------------------------------------',
      'Item Value (incl. 18% GST):                        INR 94,990.00',
      'Payment Method: UPI / HDFC Credit Card (Paid in Full)',
      'Warranty: 1-Year On-Site Manufacturer Warranty Active',
      '',
      '[Sample placeholder generated locally by EscalateIN for testing]',
    ],
    jobsheet: [
      'RMA / Job Sheet No: INBLR-2603-7741',
      'Date Logged: 18 Mar 2026   |   Visit: 2nd Repair Attempt (Same Fault)',
      'Reported Issue: Display panel flickering & sudden motherboard shutdown',
      'Diagnosis: Motherboard + OLED Display Panel defective under warranty',
      '--------------------------------------------------------------------',
      'Status: "Spare part awaited from warehouse" (Pending > 24 Days)',
      'Promised TAT: 7 working days — Breached without replacement unit',
      '',
      '[Sample placeholder generated locally by EscalateIN for testing]',
    ],
    email: [
      'From: Aarav Sharma <aarav.sharma@example.in>',
      'To: rc_india@asus.com (Level 1 Support)',
      'Date: 08 Apr 2026, 11:20 AM IST',
      '--------------------------------------------------------------------',
      'Subject: Unresolved RMA INBLR-2603-7741 — Request Refund / Replacement',
      'Body: It has been 21 days since my laptop was deposited at the service',
      'centre. Despite 4 follow-up calls, no confirmed repair date or DOA',
      'replacement has been issued. Escalating to Grievance Officer next.',
      '',
      '[Sample placeholder generated locally by EscalateIN for testing]',
    ],
  };

  let y = 152;
  for (const line of linesByKind[kind]) {
    ctx.font = line.startsWith('[') ? 'italic 15px sans-serif' : '18px monospace';
    ctx.fillStyle = line.startsWith('[') ? '#64748b' : '#1e293b';
    ctx.fillText(line, 76, y);
    y += 38;
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  return {
    dataUrl,
    sizeBytes: estimateDataUrlBytes(dataUrl),
  };
}
