import { ref } from 'vue';

export type ThemeChoice = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'brifle.theme';
const choice = ref<ThemeChoice>('system');
const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

function apply() {
  const dark = choice.value === 'dark' || (choice.value === 'system' && !!media?.matches);
  document.documentElement.classList.toggle('app-dark', dark);
  syncWindowButtons();
}

/** Windows/Linux draw the window buttons themselves: give them the title bar colours of the current theme. */
function syncWindowButtons() {
  const style = getComputedStyle(document.documentElement);
  const color = style.getPropertyValue('--bg-marke-stark').trim();
  const symbolColor = style.getPropertyValue('--text-auf-marke-stark').trim();
  if (color && symbolColor) void window.electronApi?.setTitleBarOverlay?.(color, symbolColor).catch(() => {});
}

/** Reads the saved choice and follows the OS while it is "system". Call once before mounting. */
export function applyStoredTheme() {
  const saved = localStorage.getItem(STORAGE_KEY);
  choice.value = saved === 'light' || saved === 'dark' ? saved : 'system';
  media?.addEventListener('change', apply);
  apply();
}

/** Theme switch for Einstellungen → Darstellung. */
export function useTheme() {
  return {
    choice,
    setChoice: (value: ThemeChoice) => {
      choice.value = value;
      localStorage.setItem(STORAGE_KEY, value);
      apply();
    },
  };
}
