import type { ThemeMode } from '../types';

export interface UserPrefs {
  theme: ThemeMode;
  activeCaseId: string | null;
}

const PREFS_KEY = 'escalatein_prefs';

const DEFAULT_PREFS: UserPrefs = {
  theme: 'light',
  activeCaseId: null,
};

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

/**
 * Lightweight preferences ONLY (theme & activeCaseId).
 * NEVER store images, evidence, or PDFs in chrome.storage.local.
 */
export async function getPrefs(): Promise<UserPrefs> {
  if (hasChromeStorage()) {
    try {
      const result = await chrome.storage.local.get(PREFS_KEY);
      const saved = result[PREFS_KEY] as Partial<UserPrefs> | undefined;
      return {
        theme: saved?.theme === 'dark' ? 'dark' : 'light',
        activeCaseId: typeof saved?.activeCaseId === 'string' ? saved.activeCaseId : null,
      };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  }

  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const saved = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      theme: saved.theme === 'dark' ? 'dark' : 'light',
      activeCaseId: typeof saved.activeCaseId === 'string' ? saved.activeCaseId : null,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export async function updatePrefs(patch: Partial<UserPrefs>): Promise<UserPrefs> {
  const current = await getPrefs();
  const next: UserPrefs = {
    ...current,
    ...patch,
  };

  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [PREFS_KEY]: next });
  } else {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  }

  return next;
}
