#!/usr/bin/env node
/**
 * One-time script to fetch and parse the official NCH Convergence Partners table
 * from https://consumerhelpline.gov.in/public/convergencepartners
 * into src/data/nchPartners.json as:
 *   Array<{ brand: string; legalName: string }>
 *
 * Usage:
 *   node scripts/fetch-nch-partners.mjs
 *   node scripts/fetch-nch-partners.mjs --csv path/to/convergence-partners.csv
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT_DIR, 'src', 'data', 'nchPartners.json');
const SOURCE_URL = 'https://consumerhelpline.gov.in/public/convergencepartners';

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '));
}

function parseCsvLine(line) {
  const cols = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

function normalizeAndDedupe(records) {
  const seen = new Set();
  const clean = [];
  for (const r of records) {
    const brand = (r.brand || '').replace(/\s+/g, ' ').trim();
    const legalName = (r.legalName || brand).replace(/\s+/g, ' ').trim();
    if (!brand && !legalName) continue;
    const key = `${brand.toLowerCase()}||${legalName.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({
      brand: brand || legalName,
      legalName: legalName || brand,
    });
  }
  clean.sort((a, b) => a.brand.localeCompare(b.brand, 'en-IN', { sensitivity: 'base' }));
  return clean;
}

function parseHtmlTables(html) {
  const results = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const rowHtml = rowMatch[1];

    const cells = [];
    const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let cellMatch;
    while ((cellMatch = cellRegex.exec(rowHtml)) !== null) {
      cells.push(stripTags(cellMatch[1]));
    }

    // Header rows typically have zero <td> cells (only <th>)
    if (cells.length === 0) continue;

    let brand = '';
    let legalName = '';

    const firstIsNum = /^\d+\.?$/.test(cells[0]);
    if (firstIsNum && cells.length >= 3) {
      brand = cells[1];
      legalName = cells[2];
    } else if (firstIsNum && cells.length === 2) {
      brand = cells[1];
      legalName = cells[1];
    } else if (!firstIsNum && cells.length >= 2) {
      // Official NCH table format: <th scope="row">112</th><td>Brand</td><td>Legal Entity Name</td>
      brand = cells[0];
      legalName = cells[1];
    } else if (cells.length === 1) {
      brand = cells[0];
      legalName = cells[0];
    }

    if (brand || legalName) {
      results.push({ brand, legalName });
    }
  }

  return normalizeAndDedupe(results);
}

function parseCsvFile(csvPath) {
  const raw = fs.readFileSync(csvPath, 'utf8');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const brandIdx = header.findIndex((h) => /brand|trade|short/.test(h));
  const legalIdx = header.findIndex((h) => /legal|company|partner|entity|name/.test(h));
  const hasHeader = brandIdx !== -1 || legalIdx !== -1;

  const records = [];
  for (let i = hasHeader ? 1 : 0; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length === 0) continue;

    let brand = '';
    let legalName = '';

    if (hasHeader) {
      brand = brandIdx !== -1 ? cols[brandIdx] || '' : '';
      legalName = legalIdx !== -1 ? cols[legalIdx] || '' : '';
      if (!brand && legalName) brand = legalName;
      if (!legalName && brand) legalName = brand;
    } else if (cols.length >= 3 && /^\d+\.?$/.test(cols[0])) {
      brand = cols[1];
      legalName = cols[2];
    } else if (cols.length >= 2) {
      brand = cols[0];
      legalName = cols[1];
    } else {
      brand = cols[0];
      legalName = cols[0];
    }

    if (brand || legalName) {
      records.push({ brand, legalName });
    }
  }

  return normalizeAndDedupe(records);
}

async function fetchFromNch() {
  console.log(`Fetching ${SOURCE_URL} ...`);
  const res = await fetch(SOURCE_URL, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }

  const contentType = res.headers.get('content-type') || '';
  const body = await res.text();

  if (contentType.includes('application/json')) {
    const json = JSON.parse(body);
    const list = Array.isArray(json) ? json : json.data || json.partners || [];
    const mapped = list.map((item) => ({
      brand: String(item.brand || item.brand_name || item.company_name || item.name || ''),
      legalName: String(item.legalName || item.company_name || item.legal_name || item.name || ''),
    }));
    return normalizeAndDedupe(mapped);
  }

  // Check if HTML contains embedded JSON or DataTables AJAX endpoint
  const parsedRows = parseHtmlTables(body);
  if (parsedRows.length > 0) {
    return parsedRows;
  }

  // Look for embedded JSON array or AJAX URL hint in page scripts
  const ajaxMatch = body.match(/["']([^"']*convergence[^"']*(?:json|list|data|partner)[^"']*)["']/i);
  if (ajaxMatch) {
    const ajaxUrl = new URL(ajaxMatch[1], SOURCE_URL).toString();
    console.log(`Discovered data endpoint: ${ajaxUrl}`);
    const ajaxRes = await fetch(ajaxUrl, {
      headers: { Accept: 'application/json, text/plain, */*' },
    });
    if (ajaxRes.ok) {
      const ajaxJson = await ajaxRes.json();
      const list = Array.isArray(ajaxJson) ? ajaxJson : ajaxJson.data || [];
      const mapped = list.map((item) => {
        if (Array.isArray(item)) {
          return {
            brand: stripTags(String(item[1] || item[0] || '')),
            legalName: stripTags(String(item[2] || item[1] || item[0] || '')),
          };
        }
        return {
          brand: stripTags(String(item.brand || item.brand_name || item.company_name || item.name || '')),
          legalName: stripTags(String(item.legalName || item.company_name || item.legal_name || item.name || '')),
        };
      });
      return normalizeAndDedupe(mapped);
    }
  }

  throw new Error(
    `Page loaded (${body.length} bytes) but no partner rows could be parsed automatically. Use --csv <file> fallback.`
  );
}

async function main() {
  const args = process.argv.slice(2);
  const csvFlagIdx = args.indexOf('--csv');

  let partners = [];
  if (csvFlagIdx !== -1) {
    const csvPath = args[csvFlagIdx + 1];
    if (!csvPath || !fs.existsSync(csvPath)) {
      console.error('Usage: node scripts/fetch-nch-partners.mjs --csv <path-to-file.csv>');
      process.exit(1);
    }
    console.log(`Parsing local CSV: ${csvPath}`);
    partners = parseCsvFile(csvPath);
  } else {
    partners = await fetchFromNch();
  }

  if (partners.length === 0) {
    console.error('No partner entries parsed. Refusing to overwrite nchPartners.json.');
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(partners, null, 2) + '\n', 'utf8');
  console.log(`Wrote ${partners.length} NCH Convergence Partners to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error('Failed to fetch NCH partners:', err.message);
  process.exit(1);
});
