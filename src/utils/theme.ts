export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'apxeluz_theme';
export const LIGHT_THEME_COLOR = '#EFF4F7';
export const DARK_THEME_COLOR = '#070D12';

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark';
}

export function resolveInitialTheme(options?: {
  storedValue?: string | null;
  prefersDark?: boolean;
}): ThemeMode {
  const stored = options?.storedValue;
  if (isValidThemeMode(stored)) {
    return stored;
  }
  return options?.prefersDark ? 'dark' : 'light';
}

export function getNextThemeMode(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}

export function getThemeColorMeta(mode: ThemeMode): string {
  return mode === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;
}

export function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  let storedValue: string | null = null;
  try {
    storedValue = window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    storedValue = null;
  }

  let prefersDark = false;
  try {
    prefersDark =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    prefersDark = false;
  }

  return resolveInitialTheme({ storedValue, prefersDark });
}

export function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
    root.dataset.theme = 'dark';
  } else {
    root.classList.remove('dark');
    root.dataset.theme = 'light';
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', getThemeColorMeta(mode));
  }
}

export function persistTheme(mode: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore private mode / quota errors
  }
}

export function applyInitialTheme(): ThemeMode {
  const mode = readStoredTheme();
  applyThemeToDocument(mode);
  return mode;
}
