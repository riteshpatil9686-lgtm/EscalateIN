<div align="center">

# EscalateIN

**Privacy-First Consumer Dispute Evidence Builder & Nodal Officer Ladder for India — built for Chrome's Side Panel.**

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-2563EB?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Storage: 100% Local IndexedDB](https://img.shields.io/badge/Storage-100%25%20Local%20IndexedDB-059669?style=flat-square)](./PRIVACY.md)
[![CPA 2019 Ready](https://img.shields.io/badge/India-CPA%202019%20%26%20e--Jagriti-0F172A?style=flat-square)](#automated-notice-drafts--e-jagriti-pdf-packets)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748B?style=flat-square)](./LICENSE)

<br />

<img src="docs/banners/hero.jpg" alt="EscalateIN — Privacy-First Consumer Dispute Escalation Hub" width="100%" />

</div>

<br />

> **Disclaimer:** EscalateIN is an open-source organizational and drafting utility built to help Indian consumers document evidence and prepare structured escalations under the **Consumer Protection Act, 2019**. It does **not** constitute legal advice and is not affiliated with NCH, e-Jagriti, or any government body. Always verify current statutory officer emails and filing requirements before submitting formal complaints.

---

## Why EscalateIN?

When a brand refuses a refund, drags out a warranty repair, or ignores customer support tickets, winning a consumer dispute in India comes down to **dated proof, clean escalation records, and proper formatting**. EscalateIN sits right beside your active browser tab in Chrome's Side Panel so you can capture proof in one click, find the exact Grievance or Nodal Officer, and export an **e-Jagriti-ready A4 PDF packet under 5 MB** — without uploading a single byte to any server.

---

## 1-Click Evidence Vault & CPA 2019 Calculator

<img src="docs/banners/vault-calculator.jpg" alt="1-Click Evidence Vault and CPA 2019 Calculator" width="100%" />

- **Smart CPA 2019 Jurisdiction Engine:** Automatically determines your competent Commission (**District ≤ ₹50L**, **State ₹50L–₹2Cr**, **NCDRC > ₹2Cr**) strictly from **Amount Paid** — never from extra compensation claimed.
- **Statutory Filing Fee Calculator:** Computes official fee slabs and highlights **₹0 — Free** for paid amounts up to ₹5,00,000.
- **Section 34(2) "File From Home" Callout:** Reminds you that you can file at the District Commission in your own city instead of traveling to a company's headquarters.
- **Section 69 Limitation Countdown & SLA Tracker:** Live 2-year filing deadline countdown plus automatic follow-up alerts (`>48h` for Level 1 Support, `>7 days` for Level 2/3).
- **Multi-Format Proof Vault:** 1-click **Capture Current Tab** (auto-stamped with IST time, source URL, and Canvas JPEG compression) plus drag-and-drop support for **Images**, **PDFs**, **Call Audio (`.mp3`, `.m4a`, `.wav`)**, and **Videos (`.mp4`, `.webm`)** with editable notes and clickable cloud links.
- **Local Portability:** 1-click `.json` Case Backup & Restore stored strictly on your device via IndexedDB.

---

## 2-Tier Escalation Ladder for 2,345+ Brands

<img src="docs/banners/escalation-directory.jpg" alt="2-Tier Escalation Ladder for 2,345+ Brands" width="100%" />

- **Tier 1 — 25 Curated Major Indian Brands:** Direct Level 1 (Support), Level 2 (Grievance Officer + SLA), and Level 3 (Nodal / Appellate Officer) contacts across Electronics/Laptops, E-Commerce, Airlines, Telecom, Quick-Commerce/Food, and Fintech/Banking, with **active-tab domain auto-detection**.
- **Tier 2 — 2,345 Official NCH Convergence Partners:** Instant offline search across the official [National Consumer Helpline Convergence Partners](https://consumerhelpline.gov.in/public/convergencepartners) dataset to auto-fill exact **Legal Entity Names** into your Memo of Parties.
- **Unlisted Company Fallback:** Live brand autocomplete plus a 1-click Google officer search, inline legal entity/address/email quick-save, and direct **Level 4 Government Portal** links (**NCH `1915`**, WhatsApp `8800001915`, `consumerhelpline.gov.in`, and `e-jagriti.gov.in`).

---

## Automated Notice Drafts & e-Jagriti PDF Packets

<img src="docs/banners/drafts-pdf.jpg" alt="Automated Notice Drafts and e-Jagriti PDF Packets" width="100%" />

- **4 Auto-Populated Templates** (1-click **Copy** + pre-filled **`mailto:`**):
  1. **Level 2 — Grievance Officer Escalation Email**
  2. **Level 3 — Nodal / Appellate Officer Final Pre-Litigation Notice** (7-day deadline before NCH & e-Jagriti)
  3. **NCH (`consumerhelpline.gov.in`) Concise Grievance Summary**
  4. **e-Jagriti Verification Affidavit Template** (ready to print on stamp paper for formal filings)
- **Offline A4 e-Jagriti PDF Packet Builder (`< 5 MB`):**
  - **Page 1:** Cover Sheet, Memo of Parties, Case Particulars & CPA 2019 Jurisdiction/Fee summary.
  - **Page 2:** Index of Documents & Chronological List of Dates + dedicated **Other Digital Media & Supporting Files Log** (PDFs, audio calls, and videos with clickable cloud links).
  - **Pages 3+:** Numbered `Annexure A, B, C...` pages with IST timestamps, source URLs, and factual notes.
  - **Smart Compression Guard:** Live estimated PDF size meter with automatic adaptive compression if approaching **4.5 MB**, ensuring smooth uploads within e-Jagriti's **5 MB** limit.

---

## Extension Screenshots

| 1. Cases & CPA 2019 Calculator | 2. Evidence Vault (Timeline) | 3. Nodal Officer Ladder | 4. Drafts & e-Jagriti PDF |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/cases.png" alt="Cases Tab" width="210" /> | <img src="docs/screenshots/vault.png" alt="Vault Tab" width="210" /> | <img src="docs/screenshots/ladder.png" alt="Ladder Tab" width="210" /> | <img src="docs/screenshots/export.png" alt="Export Tab" width="210" /> |

---

## Installation

### Option 1: Install via GitHub Releases (30 Seconds)
1. Download **`EscalateIN-v1.0.0.zip`** from the [Releases](https://github.com/riteshpatil9686-lgtm/-EscalateIN/releases) page.
2. Unzip the archive to a permanent folder on your computer (`manifest.json` sits directly inside the extracted folder).
3. Open Chrome and go to `chrome://extensions`.
4. Turn on **Developer mode** (top-right toggle).
5. Click **Load unpacked** and select the unzipped folder.
6. Click the **EscalateIN** icon in Chrome's toolbar to open the Side Panel (click **Load Sample Case** to try all 4 tabs instantly).

### Option 2: Build from Source
Requires **Node.js 18+** (Node 20 recommended):

```bash
git clone https://github.com/riteshpatil9686-lgtm/-EscalateIN.git
cd -EscalateIN
npm install
npm run build
```

Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the generated `dist/` folder.

---

## Privacy & Architecture

- **100% Local-First:** Zero backend servers, zero accounts, zero analytics, and zero cloud uploads.
- **Storage Separation:** All dispute cases, screenshots, and supported media files live exclusively in **IndexedDB** (`idb`). `chrome.storage.local` stores only lightweight UI preferences (`theme` and `activeCaseId`).
- **Offline Typography & PDFs:** Built with React 18, TypeScript (strict mode), Vite, Tailwind CSS, `@crxjs/vite-plugin`, `jspdf`, `jspdf-autotable`, and locally bundled `Inter` & `JetBrains Mono` fonts.

Read the full privacy policy in [PRIVACY.md](./PRIVACY.md).

---

## Contributing

- **Request a Missing Brand:** Open a [**Missing Company (Tier 1 Request)**](.github/ISSUE_TEMPLATE/missing-company.yml) issue with the brand's official Grievance/Nodal Officer policy URL.
- **Report a Bug:** Use the [**Bug Report**](.github/ISSUE_TEMPLATE/bug-report.yml) template.

---

## License

Released under the [MIT License](./LICENSE). Copyright (c) 2026 Ritesh Patil.
