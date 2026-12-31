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
      {/* Section 1: e-Jagriti Evidence Packet PDF */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <FileDown className="h-4 w-4 text-[#2563EB] dark:text-[#3B82F6]" />
              <h2 className="text-xs font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
                e-Jagriti Evidence Packet (PDF)
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] tabular-lining text-[#64748B] dark:text-[#94A3B8]">
              Cover + Index + {sizeEstimate.imageCount}{' '}
              {sizeEstimate.imageCount === 1 ? 'Annexure' : 'Annexures'}
              {sizeEstimate.otherMediaCount > 0
                ? ` + ${sizeEstimate.otherMediaCount} Media Log`
                : ''}{' '}
              ({sizeEstimate.pageCount} A4 pages)
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#059669] dark:bg-emerald-950/50 dark:text-emerald-400">
            <ShieldCheck className="h-3 w-3" />
            Offline
          </span>
        </div>

        {/* Live Estimated Size Meter */}
        <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]/60">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">
              Estimated PDF size
            </span>
            <span
              className={`font-mono text-[11px] font-semibold tabular-lining ${
                sizeEstimate.exceedsTarget
                  ? 'text-[#DC2626] dark:text-red-400'
                  : sizeEstimate.approachingLimit
                    ? 'text-[#D97706] dark:text-amber-400'
                    : 'text-[#059669] dark:text-emerald-400'
              }`}
            >
              {formatBytes(sizeEstimate.estimatedBytes)} / 5.00 MB limit
            </span>
          </div>

          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
            <div
              className={`h-full rounded-full transition-all ${
                sizeEstimate.exceedsTarget
                  ? 'bg-[#DC2626]'
                  : sizeEstimate.approachingLimit
                    ? 'bg-[#D97706]'
                    : 'bg-[#059669] dark:bg-emerald-500'
              }`}
              style={{ width: `${Math.max(4, sizePercent)}%` }}
            />
          </div>

          {sizeEstimate.exceedsTarget && (
            <div className="mt-2 flex items-start gap-1.5 text-[10px] leading-snug text-[#D97706] dark:text-amber-400">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Above 4.5 MB — images will auto-compress during export so your PDF stays safely under e-Jagriti&apos;s 5 MB cap.
              </span>
            </div>
          )}
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          disabled={generatingPdf}
          onClick={() => void handleDownloadPdf()}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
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
          <p className="mt-2 text-center font-mono text-[10px] font-medium tabular-lining text-[#059669] dark:text-emerald-400">
            Downloaded {formatBytes(lastPdfInfo.sizeBytes)} • {lastPdfInfo.pages} pages
            {lastPdfInfo.autoCompressed ? ' (auto-compressed)' : ''}
          </p>
        )}
      </section>

      {/* Section 2: 4 Auto-Filled Legal & Escalation Drafts */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-[#2563EB] dark:text-[#3B82F6]" />
            <h2 className="text-xs font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
              Ready-to-Send Drafts &amp; Affidavit
            </h2>
          </div>
          {isEdited && (
            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Linked Brand Contact Strip */}
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] dark:border-[#1E293B] dark:bg-[#0B1120]/60">
          <div className="flex min-w-0 items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
            <span className="truncate text-[#334155] dark:text-[#CBD5E1]">
              {selectedBrand ? (
                <>
                  Using <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{selectedBrand.brand}</strong> officer emails
                </>
              ) : activeCase.customOfficerEmail ? (
                <>
                  Custom email:{' '}
                  <strong className="font-mono text-[10px] text-[#0F172A] dark:text-[#F8FAFC]">
                    {activeCase.customOfficerEmail}
                  </strong>
                </>
              ) : (
                'No brand officer selected yet'
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('ladder')}
            className="shrink-0 text-[10px] font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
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
                className={`rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold transition ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-card dark:bg-[#3B82F6]'
                    : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A] dark:bg-[#1E293B] dark:text-[#94A3B8] dark:hover:bg-[#334155] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {tpl.shortLabel}
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
          {activeDraft.description}
        </p>

        {selectedTemplate === 'affidavit' && (
          <p className="mt-1 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
            Only needed for formal e-Jagriti filings — not required for L2/L3 emails or NCH (1915).
          </p>
        )}

        {/* Email Recipient + Subject Inputs */}
        {isEmailTemplate && (
          <div className="mt-2.5 space-y-2">
            <div>
              <label
                htmlFor="draft-to"
                className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-[11px] text-[#0F172A] outline-none focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label
                htmlFor="draft-subject"
                className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-medium text-[#0F172A] outline-none focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
              />
            </div>
          </div>
        )}

        {/* Draft Body Textarea */}
        <div className="mt-2.5">
          <label
            htmlFor="draft-body"
            className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]"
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
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 font-mono text-[11px] leading-relaxed text-[#0F172A] outline-none focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
          />
        </div>

        {/* Action Buttons */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopyDraft()}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              copied
                ? 'bg-[#059669] text-white'
                : 'border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]'
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Draft'}</span>
          </button>

          {isEmailTemplate ? (
            <button
              type="button"
              onClick={handleOpenMailto}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Open in Email</span>
            </button>
          ) : (
            <a
              href={activeDraft.portalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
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
