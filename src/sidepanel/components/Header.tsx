import React from 'react';
import { Moon, Plus, Scale, Sun } from 'lucide-react';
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
    <header className="sticky top-0 z-20 border-b border-parchment-line bg-white/95 backdrop-blur dark:border-forest-line dark:bg-forest-card/95">
      <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sage text-white dark:bg-sage-mid">
            <Scale className="h-3.5 w-3.5" />
          </div>
          <span className="truncate text-sm font-bold tracking-tight text-ink dark:text-ink-light">
            EscalateIN
          </span>
          <span className="hidden shrink-0 rounded bg-sage-tint px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-sage min-[350px]:inline-block dark:bg-sage-darkTint dark:text-sage-mint">
            Local
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onCreateCase}
            title="Start a new case"
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-sage px-2 py-1 text-xs font-semibold text-white transition hover:bg-sage-hover active:scale-[0.98] dark:bg-sage-mid dark:hover:bg-sage"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-parchment-subtle text-ink-muted transition hover:bg-parchment-line hover:text-ink dark:bg-forest-subtle dark:text-ink-lightMuted dark:hover:bg-forest-line dark:hover:text-ink-light"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {cases.length > 0 && (
        <div className="border-t border-parchment-line/80 bg-parchment/70 px-2.5 py-1.5 dark:border-forest-line/80 dark:bg-forest-bg/60">
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="active-case-select"
              className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-ink-faint dark:text-ink-lightMuted"
            >
              Case
            </label>
            <select
              id="active-case-select"
              value={activeCaseId ?? ''}
              onChange={(e) => onSelectCase(e.target.value)}
              className="w-full min-w-0 truncate rounded-md border border-parchment-line bg-white px-2 py-1 text-xs font-medium text-ink outline-none focus:border-sage dark:border-forest-line dark:bg-forest-card dark:text-ink-light dark:focus:border-sage-mint"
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
          </div>
        </div>
      )}
    </header>
  );
};
