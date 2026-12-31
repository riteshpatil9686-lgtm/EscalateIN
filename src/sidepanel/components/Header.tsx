import React from 'react';
import { ChevronDown, Moon, Plus, Scale, Sun } from 'lucide-react';
import type { DisputeCase, ThemeMode } from '../../types';

interface HeaderProps {
  cases: DisputeCase[];
  activeCaseId: string | null;
  theme: ThemeMode;
  onSelectCase: (caseId: string) => void;
  onCreateCase: () => void;
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  cases,
  activeCaseId,
  theme,
  onSelectCase,
  onCreateCase,
  onToggleTheme,
}) => {
  return (
    <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="flex items-center justify-between gap-1.5 px-3 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white dark:bg-[#1E293B] dark:text-[#F8FAFC]">
            <Scale className="h-3.5 w-3.5" />
          </div>
          <span className="truncate text-[15px] font-bold tracking-[-0.02em] text-[#0F172A] dark:text-[#F8FAFC]">
            EscalateIN
          </span>
          <span className="hidden shrink-0 rounded-md border border-[#E2E8F0] bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-[#475569] min-[350px]:inline-block dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#94A3B8]">
            LOCAL
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onCreateCase}
            title="Start a new case"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-xs font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] active:scale-[0.98] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-[#F8FAFC]"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {cases.length > 0 && (
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]/70">
          <div className="flex items-center gap-2">
            <label
              htmlFor="active-case-select"
              className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]"
            >
              CASE
            </label>
            <div className="relative min-w-0 flex-1">
              <select
                id="active-case-select"
                value={activeCaseId ?? ''}
                onChange={(e) => onSelectCase(e.target.value)}
                className="w-full min-w-0 appearance-none truncate rounded-lg border border-[#E2E8F0] bg-white py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#0F172A] shadow-card outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
              >
                {cases.map((c) => {
                  const brand = c.brandName.trim();
                  const title = c.title.trim();
                  const startsWithBrand =
                    Boolean(brand) &&
                    title.toLowerCase().startsWith(brand.toLowerCase());
                  const optionLabel =
                    brand && !startsWithBrand ? `${brand} — ${title}` : title || brand;
                  return (
                    <option key={c.id} value={c.id}>
                      {optionLabel}
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
