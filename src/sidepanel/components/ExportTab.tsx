import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Loader2,
  Mail,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { BrandEscalation, DisputeCase, EvidenceItem, TabId } from '../../types';
import { formatBytes } from '../../lib/imageUtils';
import {
  EJAGRITI_HARD_LIMIT_BYTES,
  estimatePdfPacketSize,
  generateEjagritiPdf,
  triggerBlobDownload,
} from '../../lib/pdfBuilder';
import {
  buildMailtoHref,
  generateAllDrafts,
  type DraftTemplateId,
} from '../../lib/templates';

interface ExportTabProps {
  activeCase: DisputeCase;
  evidence: EvidenceItem[];
  selectedBrand: BrandEscalation | null;
  onNavigateTab: (tab: TabId) => void;
  onNotify: (type: 'info' | 'error', text: string) => void;
}

const TEMPLATE_ORDER: DraftTemplateId[] = ['level2', 'level3', 'nch', 'affidavit'];

export const ExportTab: React.FC<ExportTabProps> = ({
  activeCase,
  evidence,
  selectedBrand,
  onNavigateTab,
  onNotify,
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<DraftTemplateId>('level2');
  const [customTo, setCustomTo] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [customBody, setCustomBody] = useState('');
  const [isEdited, setIsEdited] = useState(false);
  const [copied, setCopied] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [lastPdfInfo, setLastPdfInfo] = useState<{
    sizeBytes: number;
    pages: number;
    autoCompressed: boolean;
  } | null>(null);

  const drafts = useMemo(
    () => generateAllDrafts(activeCase, evidence, selectedBrand),
    [activeCase, evidence, selectedBrand]
  );

  const activeDraft = drafts[selectedTemplate];

  useEffect(() => {
    setCustomTo(activeDraft.recipientEmail ?? '');
    setCustomSubject(activeDraft.subject ?? '');
    setCustomBody(activeDraft.body);
    setIsEdited(false);
  }, [activeDraft]);

  const sizeEstimate = useMemo(() => estimatePdfPacketSize(evidence), [evidence]);
  const sizePercent = Math.min(
    100,
    Math.round((sizeEstimate.estimatedBytes / EJAGRITI_HARD_LIMIT_BYTES) * 100)
  );

  const handleResetDraft = () => {
    setCustomTo(activeDraft.recipientEmail ?? '');
    setCustomSubject(activeDraft.subject ?? '');
    setCustomBody(activeDraft.body);
    setIsEdited(false);
  };

  const handleCopyDraft = async () => {
    const textToCopy =
      activeDraft.subject !== undefined && customSubject.trim()
        ? `To: ${customTo || '[Officer Email]'}\nSubject: ${customSubject}\n\n${customBody}`
        : customBody;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('error', 'Clipboard copy was blocked. Select the text manually to copy.');
    }
  };

  const handleOpenMailto = () => {
    const href = buildMailtoHref(customTo, customSubject, customBody);
    window.open(href, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      const result = await generateEjagritiPdf(activeCase, evidence);
      triggerBlobDownload(result.blob, result.filename);
      setLastPdfInfo({
        sizeBytes: result.finalSizeBytes,
        pages: result.pageCount,
        autoCompressed: result.autoCompressed,
      });

      if (!result.underHardLimit) {
        onNotify(
          'error',
          `PDF downloaded (${formatBytes(result.finalSizeBytes)}), which is still over e-Jagriti's 5 MB limit. Try removing duplicate screenshots in Vault.`
        );
      } else {
        onNotify(
          'info',
          `Downloaded ${result.filename} (${formatBytes(result.finalSizeBytes)}, ${result.pageCount} pages)${
            result.autoCompressed ? ' — auto-compressed to fit under 5 MB!' : '.'
          }`
        );
      }
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to build PDF packet.'
      );
    } finally {
      setGeneratingPdf(false);
    }
  };

  const isEmailTemplate = selectedTemplate === 'level2' || selectedTemplate === 'level3';

  return (
    <div className="space-y-3 pb-3">
      {/* Section 1: e-Jagriti Evidence Packet PDF + Pre-Flight Checklist */}
      <section className="rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:bg-forest-card dark:shadow-none">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <FileDown className="h-4 w-4 text-sage dark:text-sage-mint" />
              <h2 className="text-xs font-bold tracking-tight text-ink dark:text-ink-light">
                e-Jagriti Evidence Packet (PDF)
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] text-ink-muted dark:text-ink-lightMuted">
              Cover + Index + {sizeEstimate.imageCount}{' '}
              {sizeEstimate.imageCount === 1 ? 'Annexure' : 'Annexures'}
              {sizeEstimate.otherMediaCount > 0
                ? ` + ${sizeEstimate.otherMediaCount} Media Log`
                : ''}{' '}
              ({sizeEstimate.pageCount} A4 pages)
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-sage-tint px-1.5 py-0.5 text-[10px] font-semibold text-sage dark:bg-sage-darkTint dark:text-sage-mint">
            <ShieldCheck className="h-3 w-3" />
            Offline
          </span>
        </div>

        {/* Live Estimated Size Meter */}
        <div className="mt-2.5 rounded-lg bg-parchment-subtle/80 p-2.5 dark:bg-forest-subtle">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-ink-muted dark:text-ink-lightMuted">
              Estimated PDF size
            </span>
            <span
              className={`font-bold tabular-nums ${
                sizeEstimate.exceedsTarget
                  ? 'text-crimson dark:text-crimson-darkText'
                  : sizeEstimate.approachingLimit
                    ? 'text-amberAlert dark:text-amberAlert-darkText'
                    : 'text-sage dark:text-sage-mint'
              }`}
            >
              {formatBytes(sizeEstimate.estimatedBytes)} / 5.00 MB limit
            </span>
          </div>

          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-parchment-line dark:bg-forest-line">
            <div
              className={`h-full rounded-full transition-all ${
                sizeEstimate.exceedsTarget
                  ? 'bg-crimson'
                  : sizeEstimate.approachingLimit
                    ? 'bg-amberAlert'
                    : 'bg-sage dark:bg-sage-mint'
              }`}
              style={{ width: `${Math.max(4, sizePercent)}%` }}
            />
          </div>

          {sizeEstimate.exceedsTarget && (
            <div className="mt-2 flex items-start gap-1.5 text-[10px] leading-snug text-amberAlert dark:text-amberAlert-darkText">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Above 4.5 MB — images will auto-compress during export so your PDF stays safely under e-Jagriti&apos;s 5 MB cap.
              </span>
            </div>
          )}
        </div>

        {/* Unmistakable Primary CTA */}
        <button
          type="button"
          disabled={generatingPdf}
          onClick={() => void handleDownloadPdf()}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sage px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sage-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sage-mid dark:hover:bg-sage"
        >
          {generatingPdf ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileDown className="h-4 w-4" />
          )}
          <span>
            {generatingPdf ? 'Building A4 PDF locally...' : 'Download e-Jagriti PDF'}
          </span>
        </button>

        {lastPdfInfo && (
          <p className="mt-2 text-center text-[10px] font-semibold text-sage dark:text-sage-mint">
            Downloaded {formatBytes(lastPdfInfo.sizeBytes)} • {lastPdfInfo.pages} pages
            {lastPdfInfo.autoCompressed ? ' (auto-compressed)' : ''}
          </p>
        )}
      </section>

      {/* Section 2: 4 Auto-Filled Legal & Escalation Drafts */}
      <section className="rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:bg-forest-card dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-sage dark:text-sage-mint" />
            <h2 className="text-xs font-bold tracking-tight text-ink dark:text-ink-light">
              Ready-to-Send Drafts &amp; Affidavit
            </h2>
          </div>
          {isEdited && (
            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-sage hover:underline dark:text-sage-mint"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Linked Brand Contact Strip */}
        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-parchment-subtle/80 px-2.5 py-1.5 text-[11px] dark:bg-forest-subtle">
          <div className="flex min-w-0 items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
            <span className="truncate text-ink dark:text-ink-light">
              {selectedBrand ? (
                <>
                  Using <strong>{selectedBrand.brand}</strong> officer emails
                </>
              ) : activeCase.customOfficerEmail ? (
                <>
                  Custom email: <strong className="font-mono text-[10px]">{activeCase.customOfficerEmail}</strong>
                </>
              ) : (
                'No brand officer selected yet'
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('ladder')}
            className="shrink-0 text-[10px] font-semibold text-sage hover:underline dark:text-sage-mint"
          >
            {selectedBrand || activeCase.customOfficerEmail ? 'Change' : 'Pick Brand'}
          </button>
        </div>

        {/* 4 Template Selector Pills */}
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {TEMPLATE_ORDER.map((id) => {
            const tpl = drafts[id];
            const active = selectedTemplate === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedTemplate(id)}
                className={`rounded-md px-2 py-1.5 text-center text-[11px] font-semibold transition ${
                  active
                    ? 'bg-sage text-white shadow-sm dark:bg-sage-mid'
                    : 'bg-parchment-subtle text-ink-muted hover:bg-parchment-line hover:text-ink dark:bg-forest-subtle dark:text-ink-lightMuted dark:hover:bg-forest-line dark:hover:text-ink-light'
                }`}
              >
                {tpl.shortLabel}
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-[11px] text-ink-muted dark:text-ink-lightMuted">
          {activeDraft.description}
        </p>

        {selectedTemplate === 'affidavit' && (
          <p className="mt-1 text-[10px] text-ink-faint dark:text-ink-lightMuted/80">
            Only needed for formal e-Jagriti filings — not required for L2/L3 emails or NCH (1915).
          </p>
        )}

        {/* Email Recipient + Subject Inputs */}
        {isEmailTemplate && (
          <div className="mt-2.5 space-y-2">
            <div>
              <label
                htmlFor="draft-to"
                className="mb-0.5 block text-[10px] font-semibold text-ink-muted dark:text-ink-lightMuted"
              >
                To ({activeDraft.recipientLabel})
              </label>
              <input
                id="draft-to"
                type="email"
                value={customTo}
                onChange={(e) => {
                  setCustomTo(e.target.value);
                  setIsEdited(true);
                }}
                placeholder="Enter or pick officer email from Ladder tab"
                className="w-full rounded-md border border-parchment-line bg-parchment/60 px-2.5 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-sage focus:bg-white dark:border-forest-line dark:bg-forest-subtle dark:text-ink-light dark:focus:border-sage-mint"
              />
            </div>

            <div>
              <label
                htmlFor="draft-subject"
                className="mb-0.5 block text-[10px] font-semibold text-ink-muted dark:text-ink-lightMuted"
              >
                Email Subject
              </label>
              <input
                id="draft-subject"
                type="text"
                value={customSubject}
                onChange={(e) => {
                  setCustomSubject(e.target.value);
                  setIsEdited(true);
                }}
                className="w-full rounded-md border border-parchment-line bg-parchment/60 px-2.5 py-1.5 text-[11px] font-medium text-ink outline-none focus:border-sage focus:bg-white dark:border-forest-line dark:bg-forest-subtle dark:text-ink-light dark:focus:border-sage-mint"
              />
            </div>
          </div>
        )}

        {/* Draft Body Textarea */}
        <div className="mt-2.5">
          <label
            htmlFor="draft-body"
            className="mb-0.5 block text-[10px] font-semibold text-ink-muted dark:text-ink-lightMuted"
          >
            Formal Draft Text (Editable before copying)
          </label>
          <textarea
            id="draft-body"
            rows={11}
            value={customBody}
            onChange={(e) => {
              setCustomBody(e.target.value);
              setIsEdited(true);
            }}
            className="w-full rounded-lg border border-parchment-line bg-parchment/50 p-2.5 font-mono text-[11px] leading-relaxed text-ink outline-none focus:border-sage focus:bg-white dark:border-forest-line dark:bg-forest-subtle/80 dark:text-ink-light dark:focus:border-sage-mint"
          />
        </div>

        {/* Action Buttons */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopyDraft()}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              copied
                ? 'bg-sage text-white dark:bg-sage-mid'
                : 'bg-parchment-subtle text-ink hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-light dark:hover:bg-forest-line'
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Draft'}</span>
          </button>

          {isEmailTemplate ? (
            <button
              type="button"
              onClick={handleOpenMailto}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sage px-3 py-2 text-xs font-semibold text-white transition hover:bg-sage-hover dark:bg-sage-mid dark:hover:bg-sage"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Open in Email</span>
            </button>
          ) : (
            <a
              href={activeDraft.portalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sage px-3 py-2 text-xs font-semibold text-white transition hover:bg-sage-hover dark:bg-sage-mid dark:hover:bg-sage"
            >
              <span>{activeDraft.portalLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </section>
    </div>
  );
};
