# EscalateIN

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-1F5A45?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Storage: Local IndexedDB](https://img.shields.io/badge/Storage-100%25%20Local%20IndexedDB-2A7258?style=flat-square)](./PRIVACY.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-526059?style=flat-square)](./LICENSE)

**A 100% private, client-side Consumer Dispute Evidence Builder & Nodal Officer Ladder for India — built for Chrome's Side Panel.**

> **Disclaimer:** EscalateIN is an organizational and drafting utility designed to help Indian consumers keep structured evidence and prepare escalation emails/packets under the Consumer Protection Act, 2019. It is **not legal advice** and is not affiliated with NCH, e-Jagriti, or any government body. Always verify official officer emails and statutory requirements before filing.

---

## Key Features

- **CPA 2019 Case Manager & Smart Calculator**
  - Create, edit, switch, and delete multiple dispute cases with JSON Backup & Restore.
  - Calculates pecuniary **jurisdiction strictly from Amount Paid** (District ≤ ₹50L, State ₹50L–₹2Cr, NCDRC > ₹2Cr).
  - Displays statutory **filing fee slabs** (highlighting **₹0 — Free** up to ₹5,00,000 paid).
  - Tracks **Section 69 2-year limitation countdown** and **SLA escalation alerts** (>48 hrs for Level 1, >7 days for Level 2/3).
  - Includes a **Section 34(2) "File From Home"** callout showing you can file at your own city's District Commission.
- **1-Click Evidence Vault (Multi-Format)**
  - **Capture Current Tab** with automatic IST timestamping, source URL stamping, and HTML5 Canvas JPEG compression (`<=1400px`, `q=0.78`).
  - Drag-and-drop or upload **Images** (`.png`, `.jpg`, `.webp`), **PDFs** (`.pdf`), **Audio recordings** (`.mp3`, `.m4a`, `.wav`), and **Videos** (`.mp4`, `.webm`).
  - Chronological `Annexure A, B, C...` timeline with editable categories, 1-line factual notes, duration/summary notes, and optional clickable Google Drive/cloud links.
  - All files and case data are stored strictly locally in **IndexedDB**.
- **2-Tier India Escalation Directory**
  - **Tier 1:** 25 curated major Indian brands (Electronics, E-Commerce, Airlines, Telecom, Quick-Commerce/Food, Fintech/Banking) with L1/L2/L3 emails, SLAs, official Grievance URLs, and **active-tab domain auto-detection**.
  - **Tier 2:** **2,345 official NCH Convergence Partners** sourced from `consumerhelpline.gov.in` with exact legal entity names for your Memo of Parties.
  - **Unlisted Company Fallback:** Live brand autocomplete plus a helpful fallback card with a 1-click Google officer search, inline legal name/address/email quick-save, and direct Level 4 links (**NCH `1915`**, WhatsApp `8800001915`, `consumerhelpline.gov.in`, and `e-jagriti.gov.in`).
- **Ready-to-Send Legal & Escalation Drafts**
  - 4 auto-populated templates with 1-click **Copy** and pre-filled **`mailto:`**:
    1. Level 2 — Grievance Officer Escalation Email
    2. Level 3 — Nodal / Appellate Officer Final Pre-Litigation Notice (7-day deadline)
    3. NCH (`consumerhelpline.gov.in`) Concise Grievance Summary
    4. e-Jagriti Verification Affidavit Template
- **Offline e-Jagriti PDF Packet Builder (< 5 MB)**
  - Powered 100% locally by `jspdf` + `jspdf-autotable` — zero server uploads.
  - **Page 1:** Cover Sheet, Memo of Parties, Case Particulars & CPA 2019 summary.
  - **Page 2:** Index of Documents & Chronological List of Dates + dedicated **Other Digital Media & Supporting Files Log** (PDFs, audio, video with clickable cloud links).
  - **Pages 3+:** Numbered `Annexure A, B, ...` image pages with IST timestamps, source URLs, and factual notes.
  - Live estimated PDF size meter with automatic adaptive compression to stay under e-Jagriti's **5 MB** upload limit.

---

## Screenshots

| Cases & CPA 2019 Calculator | Evidence Vault (Timeline) | Nodal Officer Ladder | Drafts & e-Jagriti PDF |
| :---: | :---: | :---: | :---: |
| ![Cases Tab](docs/screenshots/cases.png) | ![Vault Tab](docs/screenshots/vault.png) | ![Ladder Tab](docs/screenshots/ladder.png) | ![Export Tab](docs/screenshots/export.png) |

---

## Installation

### Option 1: Install via Releases (30 Seconds)
1. Download **`EscalateIN-v1.0.0.zip`** from the [Releases](https://github.com/riteshpatil9686-lgtm/-EscalateIN/releases) page.
2. Unzip the archive to a permanent folder on your computer (so `manifest.json` is directly inside that folder).
3. Open Chrome and navigate to `chrome://extensions`.
4. Enable **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the unzipped folder.
6. Click the **EscalateIN** toolbar icon to open the Side Panel.

### Option 2: Build from Source
Requires Node.js 18+ (Node 20 recommended):

```bash
git clone https://github.com/riteshpatil9686-lgtm/-EscalateIN.git
cd -EscalateIN
npm install
npm run build
```

Then open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the generated `dist/` folder.

---

## Privacy

EscalateIN runs **100% locally** in your browser. There are no backend servers, no user accounts, no analytics, and no cloud uploads. Read the full policy in [PRIVACY.md](./PRIVACY.md).

---

## Contributing

Missing a brand's Grievance or Nodal Officer contacts? Submit a request using our [**Missing Company** issue template](.github/ISSUE_TEMPLATE/missing-company.yml), or report issues via the [**Bug Report** template](.github/ISSUE_TEMPLATE/bug-report.yml).

---

## License

Released under the [MIT License](./LICENSE). Copyright (c) 2026 Ritesh Patil.
