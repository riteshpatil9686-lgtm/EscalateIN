---
name: chrome-ext-mv3
description: Enforces Chrome Extension Manifest V3 rules, Side Panel API patterns, CSP compliance, and IndexedDB storage. Use when editing manifest.json, background service workers, or extension UI.
---

# Chrome Extension Manifest V3 Checklist

Use this checklist whenever editing `manifest.json`, background service workers, or extension UI in EscalateIN.

## Side Panel Setup
- Declare `"sidePanel"` in `manifest.json` `"permissions"`.
- Configure `"side_panel": { "default_path": "..." }` pointing to the built side panel HTML entry.
- Use `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` (or explicit `chrome.sidePanel.open`) from the background service worker.
- Ensure no inline `<script>` tags, inline event handlers, or `eval()` are used in the side panel UI (strict MV3 CSP compliance).

## `chrome.tabs.captureVisibleTab` Permissions
- Include `"activeTab"` (or explicit host permissions where required) and `"tabs"` only if tab metadata access is genuinely needed.
- Call `chrome.tabs.captureVisibleTab` from a context with the required permissions (typically the background service worker or authorized extension page) in response to a user gesture.
- Handle errors via `chrome.runtime.lastError` or `try/catch` around the Promise API.

## IndexedDB Storage via `idb`
- Never store images, screenshots, blobs, or PDFs in `chrome.storage.local` (quota and serialization limits).
- Always persist binary and large media assets in IndexedDB using the `idb` library.
- Keep `chrome.storage.local` strictly for small JSON settings, flags, and metadata.

## Local-Only PDF Generation via `pdf-lib` / `jspdf`
- Generate PDFs entirely locally in the extension using `pdf-lib` or `jspdf`—do not upload screenshots or user data to external services.
- Avoid any dynamic code evaluation or remote script loading when configuring PDF libraries.
- Read image blobs from IndexedDB and release any temporary object URLs (`URL.revokeObjectURL`) once generation/download completes.

## Post-Edit Verification
- Run `npm run build` and confirm zero TypeScript errors.
- Inspect `dist/manifest.json` after every edit to verify `manifest_version: 3`, valid permissions, side panel paths, and service worker entry points exist in `dist/`.
