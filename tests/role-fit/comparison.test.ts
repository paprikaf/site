import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateFitBrief } from '../../server/role-fit/generation';
import { handleFitRequest } from '../../server/role-fit/handler';
import { approvedEvidence } from '../../server/role-fit/evidence';
import { compareRole } from '../../src/features/role-fit/compare-role';
import { SAMPLE_ROLE_TEXT } from '../../src/features/role-fit/sample-role';
import { localReport } from '../../src/features/role-fit/local-report';

const role = `Staff Product Engineer

Requirements
- Deliver React and TypeScript interfaces for customers and support teams.
- Build developer tools with Node.js and MCP for product integrations.
- Operate Kubernetes clusters with over 500 nodes in multiple regions.
- Maintain a shared design system with accessible components.

Preferred qualifications
Experience with PostgreSQL`;

const controller = new AbortController();
const run = (retryAt = 0) =>
  compareRole(role, retryAt, controller.signal, vi.fn());

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('role comparison in the browser', () => {
  it('shows the complete example with current citations and spends no requests', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const result = await compareRole(
      SAMPLE_ROLE_TEXT,
      0,
      controller.signal,
      vi.fn()
    );
    expect(fetch).not.toHaveBeenCalled();
    if (!('report' in result)) throw new Error(result.message);
    const { report } = result;
    expect(report.kind).toBe('sample');
    expect(report.rows).toHaveLength(6);
    expect(report.questions).toHaveLength(3);
    expect(report.rows.at(-1)).toMatchObject({
      priority: 'preferred',
      relationship: 'unknown',
      evidence: [],
    });
    for (const row of report.rows) {
      expect(SAMPLE_ROLE_TEXT).toContain(row.excerpt);
      for (const item of row.evidence) {
        expect(
          approvedEvidence.claims.find(({ id }) => id === item.id)
        ).toMatchObject({
          public: true,
          claim: item.claim,
          sources: item.sources,
          caveats: item.caveats,
        });
      }
    }
  });

  it.each([
    [null, 600],
    ['90', 90],
    ['Thu, 01 Jan 1970 00:02:00 GMT', 119],
  ] as const)(
    'respects 429 Retry-After %s across different roles',
    async (header, seconds) => {
      const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
      const fetch = vi.fn(
        async () =>
          new Response('Too Many Requests', {
            status: 429,
            headers: header ? { 'Retry-After': header } : {},
          })
      );
      vi.stubGlobal('fetch', fetch);
      const result = await run();
      expect(result).toMatchObject({
        retryAt: 1000 + seconds * 1000,
        report: { kind: 'local' },
      });
      const next = await compareRole(
        role.replace('TypeScript', 'Rust'),
        result.retryAt!,
        controller.signal,
        vi.fn()
      );
      expect(JSON.stringify(next)).toContain('Rust interfaces');
      expect(fetch).toHaveBeenCalledTimes(1);
      clock.mockReturnValue(result.retryAt!);
      await run(result.retryAt);
      expect(fetch).toHaveBeenCalledTimes(2);
    }
  );

  it('allows the next submission when the edge retry date already passed', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000);
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response(null, {
          status: 429,
          headers: { 'Retry-After': new Date(0).toUTCString() },
        })
    );
    expect((await run()).retryAt).toBe(1000);
  });

  it('avoids verb and broad keyword collisions', () => {
    const report = localReport(
      'React to production outages. You will react quickly to incidents. Operate Kubernetes clusters including networking and upgrades. Build integrations with Apollo GraphQL. Based in Montreal, Canada.'
    );
    expect(report?.rows.map((row) => row.relationship)).toEqual(
      Array(5).fill('unknown')
    );
  });

  it('skips benefits and keeps distinct evidence for multiple skills', () => {
    const report = localReport(`Requirements
- Use React and PostgreSQL in customer systems.
Compensation and benefits
- You will receive medical and dental insurance.
Preferred skills
- Experience with cloud services, e.g. Cloudflare Workers.`);
    expect(report?.rows).toMatchObject([
      {
        priority: 'required',
        evidence: [
          { id: 'builder-academy-application-engineering' },
          { id: 'independent-infrastructure' },
        ],
      },
      {
        priority: 'preferred',
        excerpt: 'Experience with cloud services, e.g. Cloudflare Workers.',
      },
    ]);
  });

  it('keeps quotes, priorities and gaps without claiming direct matches from keywords', () => {
    const report = localReport(role)!;
    expect(report.title).toBe('Staff Product Engineer');
    expect(report.rows).toHaveLength(5);
    expect(report.questions).toHaveLength(3);
    for (const row of report.rows) {
      expect(role).toContain(row.excerpt);
      expect(row.relationship).not.toBe('direct');
    }
    expect(
      report.rows.find((r) => r.excerpt.includes('Kubernetes'))
    ).toMatchObject({
      relationship: 'unknown',
      priority: 'required',
      evidence: [],
    });
    expect(
      report.rows.find((r) => r.excerpt.includes('PostgreSQL'))
    ).toMatchObject({
      relationship: 'adjacent',
      priority: 'preferred',
      evidence: [{ id: 'independent-infrastructure' }],
    });
  });

  it.each([
    () =>
      new Response(
        'data: {"type":"data-error","data":{"code":"generation-failed"}}\n\n',
        { headers: { 'Content-Type': 'text/event-stream' } }
      ),
    () =>
      new Response('data: {"type":"start"}\n\n', {
        headers: { 'Content-Type': 'text/event-stream' },
      }),
    () => new Response('Bad gateway', { status: 502 }),
    () => Response.json({ incomplete: true }),
    () => {
      throw new TypeError('Failed to fetch');
    },
  ])(
    'returns a local report when generation is unavailable (%#)',
    async (response) => {
      vi.stubGlobal('fetch', response);
      expect(await run()).toMatchObject({ report: { kind: 'local' } });
    }
  );

  it.each([400, 403, 413])(
    'preserves input and origin rejections (%i)',
    async (status) => {
      vi.stubGlobal('fetch', async () => new Response(null, { status }));
      expect(await run()).not.toHaveProperty('report');
    }
  );

  it('never substitutes a report for an intentional cancellation', async () => {
    const cancel = new AbortController();
    vi.stubGlobal('fetch', async () => {
      cancel.abort();
      throw cancel.signal.reason;
    });
    expect(
      await compareRole(role, 0, cancel.signal, vi.fn())
    ).not.toHaveProperty('report');
  });
});

const selection = {
  title: 'Staff Product Engineer',
  company: '  ',
  requirements: [
    {
      sourceExcerpt: 'Deliver React and TypeScript interfaces',
      priority: 'required',
      relationship: 'direct',
      claimIds: ['builder-academy-application-engineering'],
    },
    {
      sourceExcerpt: 'Operate Kubernetes clusters with over 500 nodes',
      priority: 'required',
      relationship: 'unknown',
      claimIds: [],
    },
  ],
};

it.each(['malformed', 'empty'])(
  'repairs %s output through the SDK and renders the server-verified stream',
  async (failure) => {
    vi.stubEnv('OPENAI_API_KEY', 'test-only');
    vi.stubEnv('FIT_MODEL', 'gpt-5.4-mini');
    const provider = vi.fn(async (_url: unknown, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      expect(body.store).toBe(false);
      expect(body.text.format.strict).toBe(true);
      if (provider.mock.calls.length === 1 && failure === 'empty') {
        return Response.json({
          id: 'resp_truncated',
          model: body.model,
          created_at: 1,
          status: 'incomplete',
          incomplete_details: { reason: 'max_output_tokens' },
          output: [{ id: 'rs_123', type: 'reasoning', summary: [] }],
          usage: { input_tokens: 123, output_tokens: 2000, total_tokens: 2123 },
        });
      }
      const text =
        provider.mock.calls.length === 1
          ? '{"title":'
          : JSON.stringify(selection);
      return Response.json({
        id: 'resp_123',
        model: body.model,
        created_at: 1,
        status: 'completed',
        output: [
          {
            id: 'msg_123',
            type: 'message',
            role: 'assistant',
            status: 'completed',
            content: [{ type: 'output_text', text, annotations: [] }],
          },
        ],
        usage: { input_tokens: 123, output_tokens: 100, total_tokens: 223 },
      });
    });
    vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
      if (url !== '/api/fit') return provider(url, init);
      const headers = new Headers(init.headers);
      headers.set('origin', 'https://paprikaf.com');
      return handleFitRequest(
        new Request('https://paprikaf.com/api/fit', { ...init, headers }),
        {
          takeFitRateLimit: () => ({ allowed: true }),
        }
      );
    });
    const result = await run();
    expect(provider).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({
      report: {
        kind: 'ai',
        title: selection.title,
        rows: [
          {
            relationship: 'direct',
            evidence: [{ id: 'builder-academy-application-engineering' }],
          },
          { relationship: 'unknown', evidence: [] },
        ],
      },
    });
  }
);

it('uses the deployment OIDC identity when explicit keys are absent', async () => {
  vi.stubEnv('OPENAI_API_KEY', '');
  vi.stubEnv('AI_GATEWAY_API_KEY', '');
  vi.stubEnv('FIT_MODEL', 'gpt-5.4-mini');
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 600 })
  ).toString('base64url');
  vi.stubEnv('VERCEL_OIDC_TOKEN', `test.${payload}.test`);
  const gateway = vi.fn<typeof fetch>(async () =>
    Response.json({
      content: [{ type: 'text', text: JSON.stringify(selection) }],
      finishReason: { unified: 'stop', raw: 'stop' },
      usage: { inputTokens: { total: 50 }, outputTokens: { total: 40 } },
    })
  );
  vi.stubGlobal('fetch', gateway);
  const brief = await generateFitBrief(role, 'test', controller.signal);
  expect(brief.role).toMatchObject({ title: selection.title, company: null });
  expect(gateway).toHaveBeenCalledTimes(1);
  const [url, init] = gateway.mock.calls[0]!;
  expect(new URL(String(url)).hostname).toBe('ai-gateway.vercel.sh');
  const headers = new Headers(init?.headers);
  expect(headers.get('ai-gateway-auth-method')).toBe('oidc');
  expect(headers.get('ai-language-model-id')).toBe('openai/gpt-5.4-mini');
});
