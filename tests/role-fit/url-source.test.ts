import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  fetchRoleFromUrl,
  htmlToText,
  parseGreenhouseUrl,
} from '../../server/role-fit/url-source';
import * as guard from '../../server/role-fit/url-guard';
import { MIN_ROLE_TEXT_LENGTH } from '../../server/role-fit/validation';

// A synthetic posting shaped like a real job board page: nav and footer chrome,
// inline style and script blocks, a config blob, entities, and list markup.
// Vendoring an actual page instead drags in that board's own client-side API
// keys and script bundles — a secret-scanning alert and 85KB of noise, for no
// extra coverage.
const jobPageHtml = readFileSync(
  fileURLToPath(new URL('./fixtures/job-page.html', import.meta.url)),
  'utf-8'
);

describe('parseGreenhouseUrl', () => {
  it('maps every public board host to the JSON API', () => {
    const cases: Array<[string, string]> = [
      [
        'https://job-boards.greenhouse.io/figma/jobs/6158162004?gh_jid=6158162004&gh_src=28109e334us',
        'https://boards-api.greenhouse.io/v1/boards/figma/jobs/6158162004',
      ],
      [
        'https://boards.greenhouse.io/acme/jobs/12345',
        'https://boards-api.greenhouse.io/v1/boards/acme/jobs/12345',
      ],
      [
        'https://job-boards.eu.greenhouse.io/acme/jobs/999',
        'https://boards-api.eu.greenhouse.io/v1/boards/acme/jobs/999',
      ],
    ];

    for (const [input, expected] of cases) {
      expect(parseGreenhouseUrl(new URL(input))?.api, input).toBe(expected);
    }
  });

  it('ignores hosts that only look like greenhouse', () => {
    for (const url of [
      'https://greenhouse.io.evil.com/acme/jobs/1',
      'https://notgreenhouse.io/acme/jobs/1',
      'https://job-boards.greenhouse.io/acme/about',
      'https://example.com/careers/1',
    ]) {
      expect(parseGreenhouseUrl(new URL(url)), url).toBeNull();
    }
  });
});

describe('htmlToText', () => {
  it('drops scripts, styles, and navigation chrome', () => {
    const text = htmlToText(
      `<nav>Home About</nav>
       <script>var secret = "leak";</script>
       <style>.a{color:red}</style>
       <p>Build products end to end.</p>
       <footer>Privacy</footer>`
    );

    expect(text).toContain('Build products end to end.');
    expect(text).not.toContain('leak');
    expect(text).not.toContain('color:red');
    expect(text).not.toContain('Home About');
    expect(text).not.toContain('Privacy');
  });

  it('keeps list and paragraph structure a role description depends on', () => {
    const text = htmlToText(
      '<p>Requirements</p><ul><li>TypeScript</li><li>React</li></ul>'
    );

    expect(text).toContain('- TypeScript');
    expect(text).toContain('- React');
  });

  it('decodes entities rather than leaking them into the prompt', () => {
    expect(
      htmlToText('<p>R&amp;D &mdash; 5&#43; years &quot;senior&quot;</p>')
    ).toBe('R&D — 5+ years "senior"');
  });

  it('survives out-of-range numeric entities and unclosed script tags without crashing', () => {
    expect(
      htmlToText('<p>Role &#9999999; &#x110000; &#55296; summary</p>')
    ).toBe('Role &#9999999; &#x110000; &#55296; summary');
    const unclosed = '<script>'.repeat(500) + '<p>Real text</p>';
    expect(htmlToText(unclosed)).toContain('Real text');
  });

  it('reads a job board page into usable role text', () => {
    const text = htmlToText(jobPageHtml);

    expect(text.length).toBeGreaterThan(MIN_ROLE_TEXT_LENGTH);
    expect(text).toContain('Staff Product Engineer');
    expect(text).toContain(
      '- Strong TypeScript and React fundamentals — 5+ years.'
    );
    expect(text).toContain('Remote — North America');
  });

  it('leaves no markup, script, style, or chrome in the extracted text', () => {
    const text = htmlToText(jobPageHtml);

    expect(text).not.toMatch(/<\/?[a-z]/i);
    expect(text).not.toContain('window.ENV');
    expect(text).not.toContain('function ');
    expect(text).not.toContain('sessionStorage');
    expect(text).not.toContain('system-ui');
    expect(text).not.toContain('Back to jobs'); // nav
    expect(text).not.toContain('Privacy policy'); // footer
    // A decoded "&" is correct ("design & go-to-market"); an encoded one is not.
    expect(text).not.toMatch(/&(amp|lt|gt|quot|rsquo|mdash|nbsp|#\d+);/);
  });
});

describe('fetchRoleFromUrl', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('validates the initial hostname once, then checks each new redirect target', async () => {
    const check = vi
      .spyOn(guard, 'assertPublicUrl')
      .mockImplementation(async (raw) => new URL(raw));
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.redirect('https://jobs.example.org/next'))
      .mockResolvedValueOnce(
        new Response(jobPageHtml, { headers: { 'Content-Type': 'text/html' } })
      );
    vi.stubGlobal('fetch', fetcher);

    await fetchRoleFromUrl(
      'https://jobs.example.org/job',
      new AbortController().signal
    );
    expect(check.mock.calls).toEqual([
      ['https://jobs.example.org/job'],
      ['https://jobs.example.org/next'],
    ]);
    expect(fetcher.mock.calls[0][1].signal).toBe(
      fetcher.mock.calls[1][1].signal
    );
  });

  it('bounds initial DNS resolution with the same nine-second deadline', async () => {
    const deadline = new AbortController();
    const timeout = vi
      .spyOn(AbortSignal, 'timeout')
      .mockReturnValue(deadline.signal);
    vi.spyOn(guard, 'assertPublicUrl').mockImplementationOnce(() => {
      queueMicrotask(() => deadline.abort());
      return new Promise(() => {});
    });
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);

    await expect(
      fetchRoleFromUrl(
        'https://jobs.example.org/job',
        new AbortController().signal
      )
    ).rejects.toMatchObject({ code: 'unreachable' });
    expect(timeout).toHaveBeenCalledExactlyOnceWith(9000);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('cancels the response stream immediately on declared overflow', async () => {
    const cancel = vi.fn();
    const body = new ReadableStream<Uint8Array>({ cancel });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(body, {
          headers: { 'Content-Type': 'text/html', 'Content-Length': '2000001' },
        })
      )
    );
    await expect(
      fetchRoleFromUrl('https://1.1.1.1/job', new AbortController().signal)
    ).rejects.toMatchObject({ code: 'too-large' });
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('reports blocked redirect destinations just like blocked initial links', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(Response.redirect('https://[::1]/'));
    vi.stubGlobal('fetch', fetcher);
    await expect(
      fetchRoleFromUrl('https://1.1.1.1/job', new AbortController().signal)
    ).rejects.toMatchObject({
      code: 'blocked-host',
      message: expect.stringContaining('Paste the description'),
    });
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
