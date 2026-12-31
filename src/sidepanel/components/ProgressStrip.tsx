import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import type { TabId } from '../../types';

interface ProgressStripProps {
  activeTab: TabId;
  hasCase: boolean;
  evidenceCount: number;
  escalationLevel: number;
  onSelectTab: (tab: TabId) => void;
}

const STEPS: Array<{ id: TabId; num: number; label: string }> = [
  { id: 'cases', num: 1, label: 'Details' },
  { id: 'vault', num: 2, label: 'Proof' },
  { id: 'ladder', num: 3, label: 'Escalate' },
  { id: 'export', num: 4, label: 'PDF' },
];

export const ProgressStrip: React.FC<ProgressStripProps> = ({
  activeTab,
  hasCase,
  evidenceCount,
  escalationLevel,
  onSelectTab,
}) => {
  const isCompleted = (id: TabId): boolean => {
    if (id === 'cases') return hasCase;
    if (id === 'vault') return hasCase && evidenceCount > 0;
    if (id === 'ladder') return hasCase && escalationLevel >= 2;
    return false;
  };

  return (
    <div className="border-b border-[#E2E8F0] bg-white px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="flex items-center justify-between gap-0.5">
        {STEPS.map((step, idx) => {
          const isActive = activeTab === step.id;
          const done = isCompleted(step.id);

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => onSelectTab(step.id)}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  isActive
                    ? 'bg-[#2563EB] font-semibold text-white shadow-card dark:bg-[#3B82F6]'
                    : done
                      ? 'text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]'
                      : 'text-[#64748B] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tabular-lining ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : done
                        ? 'bg-[#ECFDF5] text-[#059669] dark:bg-emerald-950/70 dark:text-emerald-400'
                        : 'bg-[#E2E8F0] text-[#64748B] dark:bg-[#1E293B] dark:text-[#94A3B8]'
                  }`}
                >
                  {done && !isActive ? <Check className="h-2.5 w-2.5 stroke-[2.5]" /> : step.num}
                </span>
                <span>{step.label}</span>
              </button>
              {idx < STEPS.length - 1 && (
                <ChevronRight className="h-3 w-3 shrink-0 text-[#CBD5E1] dark:text-[#334155]" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
