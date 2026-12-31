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
      {/* Main Case Summary Card */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1]">
                {activeCase.category}
              </span>
              {activeCase.brandName && (
                <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1]">
                  {activeCase.brandName}
                </span>
              )}
            </div>
            <h2 className="mt-2 text-[14px] font-bold leading-snug tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
              {activeCase.title}
            </h2>
            {activeCase.productName && (
              <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                {activeCase.productName}
              </p>
            )}
            {activeCase.orderId && (
              <div className="mt-1 inline-flex max-w-full items-center gap-1 rounded bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#475569] tabular-lining dark:bg-[#1E293B] dark:text-[#94A3B8]">
                <span className="text-[#64748B]">ID:</span>
                <span className="truncate">{activeCase.orderId}</span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onEditCase}
              title="Edit case details"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#334155] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
            >
              <Edit3 className="h-3 w-3" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete((prev) => !prev)}
              title="Delete case"
              aria-label="Delete case"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#FEF2F2] hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:bg-red-950/50 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {confirmDelete && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-[#FEF2F2] px-3 py-2 text-[11px] text-[#DC2626] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <span>Delete this case &amp; its {evidenceCount} proof files?</span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-md px-2 py-1 font-medium hover:bg-black/5 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  void onDeleteCase(activeCase.id);
                }}
                className="rounded-md bg-[#DC2626] px-2 py-1 font-semibold text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        )}

        {/* 3-Column Metrics Strip */}
        <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              PAID
            </div>
            <div className="mt-0.5 text-[13px] font-bold tabular-lining text-[#0F172A] dark:text-[#F8FAFC]">
              {formatINR(activeCase.amountPaid)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              CLAIMED
            </div>
            <div className="mt-0.5 text-[13px] font-semibold tabular-lining text-[#475569] dark:text-[#CBD5E1]">
              {formatINR(activeCase.compensationClaimed)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              PROOF
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('vault')}
              className="mt-0.5 text-[13px] font-semibold tabular-lining text-[#2563EB] hover:text-[#1D4ED8] hover:underline dark:text-[#3B82F6]"
            >
              {evidenceCount} {evidenceCount === 1 ? 'file' : 'files'} →
            </button>
          </div>
        </div>
      </section>

      {showUnlistedNotice && (
        <UnlistedCompanyNotice onOpenLadder={onOpenLadderForUnlisted} />
      )}

      {/* Filing Court & Fee (CPA 2019) Card */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Landmark className="h-4 w-4 text-[#2563EB] dark:text-[#3B82F6]" />
            <h3 className="text-xs font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
              Filing Court &amp; Fee (CPA 2019)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowPaidTooltip((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#2563EB] hover:bg-[#EFF6FF] dark:text-[#3B82F6] dark:hover:bg-[#172554]/60"
          >
            <Info className="h-3 w-3" />
            <span>Why paid?</span>
          </button>
        </div>

        {showPaidTooltip && (
          <div className="mt-2.5 rounded-lg border border-blue-100 bg-[#EFF6FF] p-2.5 text-[11px] leading-relaxed text-[#0F172A] dark:border-blue-900/50 dark:bg-[#172554]/50 dark:text-[#CBD5E1]">
            Under the <strong>Consumer Protection Act, 2019</strong>, your consumer court level and government filing fee depend strictly on the <strong>Amount You Paid</strong>—not on the extra compensation you ask for.
          </div>
        )}

        {/* Two Equal Nested Boxes */}
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]/60">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Where to File
            </div>
            <div className="mt-1 text-xs font-bold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
              {summary.jurisdiction.shortName}
            </div>
            <div className="mt-1 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
              {summary.jurisdiction.slabDescription}
            </div>
          </div>

          <div
            className={`rounded-lg border p-2.5 ${
              summary.filingFee.isFree
                ? 'border-emerald-200/80 bg-[#ECFDF5] dark:border-emerald-900/60 dark:bg-emerald-950/30'
                : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#0B1120]/60'
            }`}
          >
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              <ReceiptIndianRupee className="h-3 w-3" />
              <span>Govt Fee</span>
            </div>
            <div
              className={`mt-1 text-sm font-bold tabular-lining ${
                summary.filingFee.isFree
                  ? 'text-[#059669] dark:text-emerald-400'
                  : 'text-[#0F172A] dark:text-[#F8FAFC]'
              }`}
            >
              {summary.filingFee.displayLabel}
            </div>
            <div className="mt-0.5 text-[10px] leading-snug text-[#475569] dark:text-[#94A3B8]">
              {summary.filingFee.slabNote}
            </div>
          </div>
        </div>

        {/* Section 34(2) File From Home Callout */}
        <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-[11px] leading-snug text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120]/60 dark:text-[#CBD5E1]">
          <Home className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#3B82F6]" />
          <span>
            <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              File From Home (Sec 34(2)):
            </strong>{' '}
            You can file at the District Commission in{' '}
            <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {userCity || 'your city'}
            </strong>{' '}
            — you don&apos;t need to travel to the company&apos;s headquarters.
            {!userCity && (
              <button
                type="button"
                onClick={onEditCase}
                className="ml-1 font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
              >
                Add city
              </button>
            )}
          </span>
        </div>

        {/* Section 69 2-Year Filing Limit */}
        <div
          className={`mt-2 flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs ${
            summary.limitation.status === 'expired'
              ? 'border-red-200 bg-[#FEF2F2] text-[#DC2626] dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
              : summary.limitation.status === 'urgent'
                ? 'border-amber-200 bg-[#FFFBEB] text-[#D97706] dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120]/60 dark:text-[#CBD5E1]'
          }`}
        >
          <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748B] dark:text-[#94A3B8]" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                2-Year Filing Limit
              </span>
              <span
                className={`text-[11px] font-bold tabular-lining ${
                  summary.limitation.status === 'ok'
                    ? 'text-[#059669] dark:text-emerald-400'
                    : ''
                }`}
              >
                {summary.limitation.headline}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
              {summary.limitation.detail}
            </p>
          </div>
        </div>
      </section>

      {/* Escalation Stage & Wait Tracker */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-[#2563EB] dark:text-[#3B82F6]" />
            <h3 className="text-xs font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
              Escalation Stage &amp; Wait Tracker
            </h3>
          </div>
          <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 font-mono text-[10px] font-medium text-[#475569] dark:bg-[#1E293B] dark:text-[#94A3B8]">
            {summary.sla.thresholdLabel}
          </span>
        </div>

        {/* Segmented Control inside #F1F5F9 Track */}
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
          {([1, 2, 3, 4] as EscalationLevel[]).map((lvl) => {
            const active = activeCase.currentLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => void handleStageChange(lvl)}
                className={`rounded-md px-1.5 py-1.5 text-center text-[11px] font-semibold transition ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-card dark:bg-[#3B82F6]'
                    : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
                }`}
              >
                Lvl {lvl}
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {ESCALATION_LEVEL_LABELS[activeCase.currentLevel]}
          </span>
          <button
            type="button"
            onClick={() => void handleMarkContactedToday()}
            className="shrink-0 text-[10px] font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
          >
            Mark contacted today
          </button>
        </div>

        <div
          className={`mt-2.5 rounded-lg border p-2.5 text-xs ${
            summary.sla.status === 'overdue'
              ? 'border-amber-200 bg-[#FFFBEB] text-[#D97706] dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300'
              : summary.sla.status === 'ok' || summary.sla.status === 'govt'
                ? 'border-emerald-200/80 bg-[#ECFDF5] text-[#059669] dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120]/60 dark:text-[#94A3B8]'
          }`}
        >
          <div className="flex items-start gap-2">
            {summary.sla.status === 'overdue' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold tabular-lining">{summary.sla.headline}</div>
              <p className="mt-0.5 text-[10px] leading-snug text-[#475569] dark:text-[#CBD5E1]">
                {summary.sla.recommendedAction}
              </p>
              {activeCase.lastEscalationDate && (
                <p className="mt-1 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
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
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#D97706] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-amber-700"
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
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
              Local Backup &amp; Restore
            </h3>
            <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
              Export or restore your case + screenshots as a .json file
            </p>
          </div>
          <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-lining text-[#475569] dark:bg-[#1E293B] dark:text-[#94A3B8]">
            {casesCount} {casesCount === 1 ? 'case' : 'cases'}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void onExportJson(activeCase.id)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#334155] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export .json</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#334155] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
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
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-medium text-[#475569] transition hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB] dark:border-[#334155] dark:bg-[#0B1120]/50 dark:text-[#94A3B8] dark:hover:border-[#3B82F6] dark:hover:text-[#3B82F6]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Load a Sample Demo Case</span>
        </button>
      </section>
    </div>
  );
};
