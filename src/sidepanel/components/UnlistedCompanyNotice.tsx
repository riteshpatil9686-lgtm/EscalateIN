import React from 'react';
import { Building2 } from 'lucide-react';

interface UnlistedCompanyNoticeProps {
  onOpenLadder: () => void;
}

export const UnlistedCompanyNotice: React.FC<UnlistedCompanyNoticeProps> = ({
  onOpenLadder,
}) => {
  return (
    <div className="flex items-start justify-between gap-2 rounded-lg border border-amber-200 bg-[#FFFBEB] px-3 py-2 text-[11px] leading-snug text-[#475569] dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-[#CBD5E1]">
      <div className="flex min-w-0 items-start gap-1.5">
        <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706] dark:text-amber-400" />
        <span>
          Unlisted company — add their email/address from your invoice, or escalate directly via NCH / e-Jagriti.
        </span>
      </div>
      <button
        type="button"
        onClick={onOpenLadder}
        className="shrink-0 self-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-[#2563EB] transition hover:bg-[#EFF6FF] dark:text-[#3B82F6] dark:hover:bg-[#172554]/60"
      >
        Open Ladder →
      </button>
    </div>
  );
};
