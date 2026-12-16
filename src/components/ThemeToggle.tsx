import { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'light' | 'dark';

function preference(value: string | null): Theme | null {
  return value === 'dark' || value === 'light' ? value : null;
}

function storedTheme() {
  try {
    return preference(localStorage.getItem('theme'));
  } catch {
    return null;
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]'
  );
  if (meta) meta.content = theme === 'dark' ? '#0B0B0C' : '#FFFFFF';
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  );
  const explicit = useRef<Theme | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    function syncTheme() {
      const next = explicit.current ?? (media.matches ? 'dark' : 'light');
      applyTheme(next);
      setTheme(next);
    }
    function onStorage(event: StorageEvent) {
      if (event.key === 'theme' || event.key === null) {
        explicit.current = storedTheme();
        syncTheme();
      }
    }
    explicit.current = storedTheme();
    syncTheme();
    media.addEventListener('change', syncTheme);
    window.addEventListener('storage', onStorage);
    return () => {
      media.removeEventListener('change', syncTheme);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    explicit.current = next;
    applyTheme(next);
    setTheme(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* The selection still applies for this visit. */
    }
  };

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggle}
      aria-label="Dark theme"
      aria-pressed={theme === 'dark'}
      title={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
    >
      <span className="icon-swap" aria-hidden="true">
        <Sun data-visible={theme === 'dark'} />
        <Moon data-visible={theme === 'light'} />
      </span>
    </button>
  );
}
