import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Home,
  Info,
  Landmark,
  ReceiptIndianRupee,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DisputeCase, EscalationLevel, TabId } from '../../types';
import {
  computeCpaSummary,
  ESCALATION_LEVEL_LABELS,
  formatINR,
} from '../../lib/cpaCalculator';
import { formatISTDateOnly } from '../../lib/imageUtils';
import { UnlistedCompanyNotice } from './UnlistedCompanyNotice';

interface CasesTabProps {
  activeCase: DisputeCase;
  casesCount: number;
  evidenceCount: number;
  showUnlistedNotice: boolean;
  onEditCase: () => void;
  onDeleteCase: (caseId: string) => Promise<void>;
  onQuickUpdateCase: (updated: DisputeCase) => Promise<void>;
  onExportJson: (caseId: string) => Promise<void>;
  onImportJson: (file: File) => Promise<void>;
  onLoadSampleCase: () => Promise<void>;
  onNavigateTab: (tab: TabId) => void;
  onOpenLadderForUnlisted: () => void;
}

export const CasesTab: React.FC<CasesTabProps> = ({
  activeCase,
  casesCount,
  evidenceCount,
  showUnlistedNotice,
  onEditCase,
  onDeleteCase,
  onQuickUpdateCase,
  onExportJson,
  onImportJson,
  onLoadSampleCase,
  onNavigateTab,
  onOpenLadderForUnlisted,
}) => {
  const [showPaidTooltip, setShowPaidTooltip] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const summary = useMemo(() => computeCpaSummary(activeCase), [activeCase]);

  const userCity = useMemo(() => {
    const raw = activeCase.complainant.cityState.trim();
    if (!raw) return '';
    return raw.split(',')[0]?.trim() || raw;
  }, [activeCase.complainant.cityState]);

  const handleStageChange = async (newLevel: EscalationLevel) => {
    await onQuickUpdateCase({
      ...activeCase,
      currentLevel: newLevel,
    });
  };

  const handleMarkContactedToday = async () => {
    const today = new Date().toISOString().slice(0, 10);
    await onQuickUpdateCase({
      ...activeCase,
      lastEscalationDate: today,
    });
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onImportJson(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-3 pb-3">
      {/* Active Case Summary */}
      <section className="rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:bg-forest-card dark:shadow-none">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-sage-tint px-1.5 py-0.5 text-[10px] font-semibold text-sage dark:bg-sage-darkTint dark:text-sage-mint">
                {activeCase.category}
              </span>
              {activeCase.brandName && (
                <span className="rounded bg-parchment-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted dark:bg-forest-subtle dark:text-ink-lightMuted">
                  {activeCase.brandName}
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-[13px] font-bold leading-snug tracking-tight text-ink dark:text-ink-light">
              {activeCase.title}
            </h2>
            {(activeCase.productName || activeCase.orderId) && (
              <p className="mt-0.5 text-[11px] text-ink-muted dark:text-ink-lightMuted">
                {activeCase.productName}
                {activeCase.productName && activeCase.orderId ? ' • ' : ''}
                {activeCase.orderId ? `ID: ${activeCase.orderId}` : ''}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onEditCase}
              title="Edit case details"
              className="inline-flex items-center gap-1 rounded-md bg-parchment-subtle px-2 py-1.5 text-[11px] font-semibold text-ink transition hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-light dark:hover:bg-forest-line"
            >
              <Edit3 className="h-3 w-3" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete((prev) => !prev)}
              title="Delete case"
              aria-label="Delete case"
              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-faint transition hover:bg-crimson-soft hover:text-crimson dark:text-ink-lightMuted dark:hover:bg-crimson-darkSoft dark:hover:text-crimson-darkText"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {confirmDelete && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-crimson-border bg-crimson-soft px-2.5 py-2 text-[11px] text-crimson dark:border-crimson-darkBorder dark:bg-crimson-darkSoft dark:text-crimson-darkText">
            <span>Delete this case &amp; its {evidenceCount} proof files?</span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded px-2 py-1 font-medium hover:bg-black/5 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  void onDeleteCase(activeCase.id);
                }}
                className="rounded bg-crimson px-2 py-1 font-semibold text-white hover:opacity-90"
              >
                Delete
              </button>
            </div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-parchment-line pt-2.5 text-xs dark:border-forest-line">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-ink-faint dark:text-ink-lightMuted">
              Paid
            </div>
            <div className="mt-0.5 font-bold tabular-nums text-ink dark:text-ink-light">
              {formatINR(activeCase.amountPaid)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-ink-faint dark:text-ink-lightMuted">
              Claimed
            </div>
            <div className="mt-0.5 font-semibold tabular-nums text-ink-muted dark:text-ink-lightMuted">
              {formatINR(activeCase.compensationClaimed)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-ink-faint dark:text-ink-lightMuted">
              Proof
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('vault')}
              className="mt-0.5 font-semibold text-sage hover:underline dark:text-sage-mint"
            >
              {evidenceCount} {evidenceCount === 1 ? 'file' : 'files'} →
            </button>
          </div>
        </div>
      </section>

      {showUnlistedNotice && (
        <UnlistedCompanyNotice onOpenLadder={onOpenLadderForUnlisted} />
      )}

      {/* Consumer Forum, Fee, Section 34(2) File From Home & 2-Year Limit */}
      <section className="rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:bg-forest-card dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Landmark className="h-4 w-4 text-sage dark:text-sage-mint" />
            <h3 className="text-xs font-bold tracking-tight text-ink dark:text-ink-light">
              Filing Court &amp; Fee (CPA 2019)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowPaidTooltip((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-sage hover:bg-sage-tint dark:text-sage-mint dark:hover:bg-sage-darkTint"
          >
            <Info className="h-3 w-3" />
            <span>Why paid?</span>
          </button>
        </div>

        {showPaidTooltip && (
          <div className="mt-2 rounded-lg bg-sage-tint/80 p-2.5 text-[11px] leading-relaxed text-ink dark:bg-sage-darkTint dark:text-ink-light">
            Under the <strong>Consumer Protection Act, 2019</strong>, your consumer court level and government filing fee depend strictly on the <strong>Amount You Paid</strong>—not on the extra compensation you ask for.
          </div>
        )}

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-parchment-subtle/80 p-2.5 dark:bg-forest-subtle">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint dark:text-ink-lightMuted">
              Where to File
            </div>
            <div className="mt-0.5 text-xs font-bold leading-snug text-ink dark:text-ink-light">
              {summary.jurisdiction.shortName}
            </div>
            <div className="mt-1 text-[10px] text-ink-muted dark:text-ink-lightMuted">
              {summary.jurisdiction.slabDescription}
            </div>
          </div>

          <div
            className={`rounded-lg p-2.5 ${
              summary.filingFee.isFree
                ? 'bg-sage-tint dark:bg-sage-darkTint'
                : 'bg-parchment-subtle/80 dark:bg-forest-subtle'
            }`}
          >
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-faint dark:text-ink-lightMuted">
              <ReceiptIndianRupee className="h-3 w-3" />
              <span>Govt Fee</span>
            </div>
            <div
              className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                summary.filingFee.isFree
                  ? 'text-sage dark:text-sage-mint'
                  : 'text-ink dark:text-ink-light'
              }`}
            >
              {summary.filingFee.displayLabel}
            </div>
            <div className="mt-0.5 text-[10px] text-ink-muted dark:text-ink-lightMuted">
              {summary.filingFee.slabNote}
            </div>
          </div>
        </div>

        {/* Section 34(2) File From Home Callout */}
        <div className="mt-2 flex items-start gap-2 rounded-lg bg-sage-tint/60 px-2.5 py-2 text-[11px] leading-snug text-ink dark:bg-sage-darkTint/80 dark:text-ink-light">
          <Home className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage dark:text-sage-mint" />
          <span>
            <strong className="text-sage dark:text-sage-mint">File From Home (Sec 34(2)):</strong>{' '}
            You can file at the District Commission in{' '}
            <strong>{userCity || 'your city'}</strong> — you don&apos;t need to travel to the company&apos;s headquarters.
            {!userCity && (
              <button
                type="button"
                onClick={onEditCase}
                className="ml-1 font-semibold text-sage underline dark:text-sage-mint"
              >
                Add city
              </button>
            )}
          </span>
        </div>

        {/* Section 69 2-Year Filing Deadline */}
        <div
          className={`mt-2 flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs ${
            summary.limitation.status === 'expired'
              ? 'border border-crimson-border bg-crimson-soft text-crimson dark:border-crimson-darkBorder dark:bg-crimson-darkSoft dark:text-crimson-darkText'
              : summary.limitation.status === 'urgent'
                ? 'border border-amberAlert-border bg-amberAlert-soft text-amberAlert dark:border-amberAlert-darkBorder dark:bg-amberAlert-darkSoft dark:text-amberAlert-darkText'
                : 'bg-parchment-subtle/70 text-ink-muted dark:bg-forest-subtle/80 dark:text-ink-lightMuted'
          }`}
        >
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-ink dark:text-ink-light">
                2-Year Filing Limit
              </span>
              <span className="text-[11px] font-bold tabular-nums">
                {summary.limitation.headline}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] leading-snug">{summary.limitation.detail}</p>
          </div>
        </div>
      </section>

      {/* Escalation Stage & SLA Tracker */}
      <section className="rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:bg-forest-card dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-sage dark:text-sage-mint" />
            <h3 className="text-xs font-bold tracking-tight text-ink dark:text-ink-light">
              Escalation Stage &amp; Wait Tracker
            </h3>
          </div>
          <span className="rounded bg-parchment-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted dark:bg-forest-subtle dark:text-ink-lightMuted">
            {summary.sla.thresholdLabel}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1">
          {([1, 2, 3, 4] as EscalationLevel[]).map((lvl) => {
            const active = activeCase.currentLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => void handleStageChange(lvl)}
                className={`rounded-md px-1.5 py-1.5 text-center text-[10px] font-semibold transition ${
                  active
                    ? 'bg-sage text-white shadow-sm dark:bg-sage-mid'
                    : 'bg-parchment-subtle text-ink-muted hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-lightMuted dark:hover:bg-forest-line'
                }`}
              >
                Lvl {lvl}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-ink-muted dark:text-ink-lightMuted">
          <span className="truncate font-medium text-ink dark:text-ink-light">
            {ESCALATION_LEVEL_LABELS[activeCase.currentLevel]}
          </span>
          <button
            type="button"
            onClick={() => void handleMarkContactedToday()}
            className="shrink-0 text-[10px] font-semibold text-sage hover:underline dark:text-sage-mint"
          >
            Mark contacted today
          </button>
        </div>

        <div
          className={`mt-2 rounded-lg p-2.5 text-xs ${
            summary.sla.status === 'overdue'
              ? 'border border-amberAlert-border bg-amberAlert-soft text-amberAlert dark:border-amberAlert-darkBorder dark:bg-amberAlert-darkSoft dark:text-amberAlert-darkText'
              : summary.sla.status === 'ok' || summary.sla.status === 'govt'
                ? 'bg-sage-tint/70 text-ink dark:bg-sage-darkTint dark:text-ink-light'
                : 'bg-parchment-subtle/80 text-ink-muted dark:bg-forest-subtle dark:text-ink-lightMuted'
          }`}
        >
          <div className="flex items-start gap-2">
            {summary.sla.status === 'overdue' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage dark:text-sage-mint" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold">{summary.sla.headline}</div>
              <p className="mt-0.5 text-[10px] leading-snug opacity-90">
                {summary.sla.recommendedAction}
              </p>
              {activeCase.lastEscalationDate && (
                <p className="mt-1 text-[10px] opacity-75">
                  Last contacted: {formatISTDateOnly(activeCase.lastEscalationDate)}
                </p>
              )}
            </div>
          </div>

          {summary.sla.status === 'overdue' && (
            <button
              type="button"
              onClick={() =>
                onNavigateTab(activeCase.currentLevel >= 3 ? 'export' : 'ladder')
              }
              className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-md bg-amberAlert px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:opacity-95"
            >
              <span>
                {activeCase.currentLevel >= 3
                  ? 'Open Drafts & e-Jagriti PDF'
                  : 'Find Next Escalation Contact'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Local Backup & Restore (.json) */}
      <section className="rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(26,33,30,0.06)] dark:bg-forest-card dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold tracking-tight text-ink dark:text-ink-light">
              Local Backup &amp; Restore
            </h3>
            <p className="text-[10px] text-ink-muted dark:text-ink-lightMuted">
              Export or restore your case + screenshots as a .json file
            </p>
          </div>
          <span className="text-[10px] font-semibold text-ink-faint dark:text-ink-lightMuted">
            {casesCount} {casesCount === 1 ? 'case' : 'cases'}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void onExportJson(activeCase.id)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-parchment-subtle px-2.5 py-2 text-[11px] font-semibold text-ink transition hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-light dark:hover:bg-forest-line"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export .json</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-parchment-subtle px-2.5 py-2 text-[11px] font-semibold text-ink transition hover:bg-parchment-line dark:bg-forest-subtle dark:text-ink-light dark:hover:bg-forest-line"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import .json</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFileChange(e)}
            className="hidden"
          />
        </div>

        <button
          type="button"
          onClick={() => void onLoadSampleCase()}
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-parchment-strong px-2.5 py-1.5 text-[11px] font-medium text-ink-muted transition hover:border-sage hover:text-sage dark:border-forest-strong dark:text-ink-lightMuted dark:hover:border-sage-mint dark:hover:text-sage-mint"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Load a Sample Demo Case</span>
        </button>
      </section>
    </div>
  );
};
