// Detect a single posting link. DNS and public address checks stay server-side.
export function detectPastedUrl(value: string): string | null {
  const text = value.trim();
  if (
    text.length > 2048 ||
    !/^https:\/\/[^/\s]/i.test(text) ||
    /[\s\\]/.test(text)
  ) {
    return null;
  }
  try {
    const url = new URL(text);
    if (url.username || url.password) return null;
    if (!url.hostname.includes('.') && !url.hostname.startsWith('['))
      return null;
    return url.href.length <= 2048 ? url.href : null;
  } catch {
    return null;
  }
}
