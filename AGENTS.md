# EscalateIN Agent Rules

## Project Overview
- **Project**: EscalateIN (Manifest V3 Chrome Extension with Side Panel, React 18, TypeScript strict mode, Vite, Tailwind CSS).

## Mandatory Rules
- Never use inline scripts or `eval()` (Manifest V3 CSP compliance).
- Never store images/PDFs in `chrome.storage.local`; always use IndexedDB.
- Always run `npm run build` and verify zero TypeScript errors before marking a task complete.
