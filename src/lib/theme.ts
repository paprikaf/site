export type Theme = 'light' | 'dark';

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;
  root.classList.add('theme-switching');
  root.dataset.theme = theme;
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]'
  );
  if (meta) meta.content = theme === 'dark' ? '#0B0B0C' : '#FFFFFF';
  void root.offsetHeight;
  requestAnimationFrame(() => root.classList.remove('theme-switching'));
}
