# Privacy Policy — EscalateIN

**Last updated:** December 31, 2026

EscalateIN is built with a strict local-first architecture. Your consumer dispute records, screenshots, invoices, and documents never leave your device.

## 1. Zero Servers, Zero Accounts, Zero Analytics
- **No backend servers:** EscalateIN does not operate any remote servers or APIs.
- **No accounts or logins:** No registration, email verification, or authentication is required.
- **No tracking or analytics:** EscalateIN collects zero telemetry, usage analytics, crash reports, or advertising identifiers.

## 2. How Your Data Is Stored
- **IndexedDB (local browser database):** All dispute cases, text drafts, screenshots, uploaded images, and supported small media files are stored exclusively in IndexedDB on your device.
- **`chrome.storage.local` (lightweight preferences only):** Used strictly for your UI theme preference (`light`/`dark`) and the currently selected `activeCaseId`. Images and PDFs are never stored in `chrome.storage.local`.
- **Local PDF generation:** e-Jagriti PDF packets are generated entirely offline in your browser using `jspdf` and `jspdf-autotable`.

## 3. Chrome Extension Permissions
EscalateIN requests only the permissions required for its core functionality:
- **`sidePanel`**: Displays the EscalateIN workspace in Chrome's Side Panel.
- **`storage`**: Persists your Light/Dark theme preference and active case ID locally.
- **`activeTab` & `tabs`**: Reads the active tab's URL and title to auto-detect brand Grievance/Nodal Officer contacts and stamp source URLs onto captured evidence.
- **`<all_urls>` host permission**: Allows `chrome.tabs.captureVisibleTab` to capture timestamped screenshots of the currently visible webpage reliably from the persistent Side Panel across tab switches.

## 4. External Links
EscalateIN includes optional convenience links to third-party websites such as official brand Grievance Redressal pages, Google search queries, the National Consumer Helpline (`consumerhelpline.gov.in`), and e-Jagriti (`e-jagriti.gov.in`), as well as any cloud links you manually paste into your evidence vault. Clicking those links opens them directly in your browser under those sites' respective privacy policies.

## 5. Data Deletion
You control all locally stored data:
- Delete individual evidence items or entire dispute cases directly inside the extension.
- **Uninstall EscalateIN** from `chrome://extensions` to permanently remove all IndexedDB and `chrome.storage.local` data stored by the extension.

## 6. Contact
For privacy questions or feedback, contact: **riteshpatil9686@gmail.com**
