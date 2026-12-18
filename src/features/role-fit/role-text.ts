export const MIN_ROLE_TEXT_LENGTH = 250;
export const MAX_ROLE_TEXT_LENGTH = 12_000;

const DANGEROUS_BLOCK_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
]);

/**
 * Strip HTML comments and complete `<tag>...</tag>` blocks for the given tag
 * names in linear time without quadratic backtracking on unclosed tags.
 */
export function stripHtmlCommentsAndBlocks(
  value: string,
  blockTags: ReadonlySet<string>
): string {
  const lower = value.toLowerCase();
  const out: string[] = [];
  let cursor = 0;

  while (cursor < value.length) {
    const nextLt = value.indexOf('<', cursor);
    if (nextLt === -1) {
      out.push(value.slice(cursor));
      break;
    }

    if (lower.startsWith('<!--', nextLt)) {
      const end = value.indexOf('-->', nextLt + 4);
      if (end !== -1) {
        out.push(value.slice(cursor, nextLt), ' ');
        cursor = end + 3;
        continue;
      }
      // Unclosed comment: drop the opener and keep scanning linearly.
      out.push(value.slice(cursor, nextLt), ' ');
      cursor = nextLt + 4;
      continue;
    }

    let nameEnd = nextLt + 1;
    while (
      nameEnd < lower.length &&
      lower.charCodeAt(nameEnd) >= 97 &&
      lower.charCodeAt(nameEnd) <= 122
    ) {
      nameEnd += 1;
    }
    const tagName = lower.slice(nextLt + 1, nameEnd);
    const afterName = lower[nameEnd];
    const validBoundary =
      afterName === '>' ||
      afterName === '/' ||
      afterName === ' ' ||
      afterName === '\t' ||
      afterName === '\n' ||
      afterName === '\r' ||
      afterName === '\f';

    if (tagName && validBoundary && blockTags.has(tagName)) {
      const openEnd = value.indexOf('>', nameEnd);
      if (openEnd !== -1) {
        const closeToken = `</${tagName}`;
        let searchFrom = openEnd + 1;
        let closeEnd = -1;
        while (searchFrom < lower.length) {
          const candidate = lower.indexOf(closeToken, searchFrom);
          if (candidate === -1) break;
          let endCursor = candidate + closeToken.length;
          while (
            endCursor < lower.length &&
            (lower[endCursor] === ' ' ||
              lower[endCursor] === '\t' ||
              lower[endCursor] === '\n' ||
              lower[endCursor] === '\r')
          ) {
            endCursor += 1;
          }
          if (lower[endCursor] === '>') {
            closeEnd = endCursor + 1;
            break;
          }
          searchFrom = candidate + closeToken.length;
        }
        if (closeEnd !== -1) {
          out.push(value.slice(cursor, nextLt), ' ');
          cursor = closeEnd;
          continue;
        }
      }
    }

    out.push(value.slice(cursor, nextLt + 1));
    cursor = nextLt + 1;
  }

  return out.join('');
}

export const htmlTagPattern =
  /<\/?[a-z][\w:-]*(?:\s[^<>]*)?\/?>|<!doctype\s[^<>]*>/gi;
const controlCharacterPattern =
  // These C0/C1 characters have no legitimate role-description meaning.
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g;
const bidiControlPattern = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

export function sanitizeRoleText(value: string): string {
  return stripHtmlCommentsAndBlocks(
    value.normalize('NFKC'),
    DANGEROUS_BLOCK_TAGS
  )
    .replace(htmlTagPattern, ' ')
    .replace(controlCharacterPattern, '')
    .replace(bidiControlPattern, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\t\f\v ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
