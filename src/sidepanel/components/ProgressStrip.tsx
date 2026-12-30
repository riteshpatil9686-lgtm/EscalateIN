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
    <div className="border-b border-parchment-line bg-parchment-subtle/70 px-2 py-1.5 dark:border-forest-line dark:bg-forest-subtle/60">
      <div className="flex items-center justify-between gap-0.5">
        {STEPS.map((step, idx) => {
          const isActive = activeTab === step.id;
          const done = isCompleted(step.id);

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => onSelectTab(step.id)}
                className={`flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium transition ${
                  isActive
                    ? 'bg-sage text-white shadow-sm dark:bg-sage-mid'
                    : done
                      ? 'text-sage hover:bg-sage-tint/80 dark:text-sage-mint dark:hover:bg-sage-darkTint'
                      : 'text-ink-muted hover:bg-parchment-line/60 dark:text-ink-lightMuted dark:hover:bg-forest-line/60'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : done
                        ? 'bg-sage-tint text-sage dark:bg-sage-darkTint dark:text-sage-mint'
                        : 'bg-parchment-line text-ink-muted dark:bg-forest-line dark:text-ink-lightMuted'
                  }`}
                >
                  {done && !isActive ? <Check className="h-2.5 w-2.5" /> : step.num}
                </span>
                <span>{step.label}</span>
              </button>
              {idx < STEPS.length - 1 && (
                <ChevronRight className="h-3 w-3 shrink-0 text-parchment-strong dark:text-forest-strong" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
