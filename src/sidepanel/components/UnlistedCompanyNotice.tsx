import React from 'react';
import { Building2 } from 'lucide-react';

interface UnlistedCompanyNoticeProps {
  onOpenLadder: () => void;
}

export const UnlistedCompanyNotice: React.FC<UnlistedCompanyNoticeProps> = ({
  onOpenLadder,
}) => {
  return (
    <div className="flex items-start justify-between gap-2 rounded-lg border border-amberAlert-border/80 bg-amberAlert-soft/80 px-2.5 py-2 text-[11px] leading-snug text-ink dark:border-amberAlert-darkBorder dark:bg-amberAlert-darkSoft/80 dark:text-ink-light">
      <div className="flex min-w-0 items-start gap-1.5">
        <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amberAlert dark:text-amberAlert-darkText" />
        <span>
          Unlisted company — add their email/address from your invoice, or escalate directly via NCH / e-Jagriti.
        </span>
      </div>
      <button
        type="button"
        onClick={onOpenLadder}
        className="shrink-0 self-center whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-bold text-sage transition hover:bg-sage-tint dark:text-sage-mint dark:hover:bg-sage-darkTint"
      >
        Open Ladder →
      </button>
    </div>
  );
};
