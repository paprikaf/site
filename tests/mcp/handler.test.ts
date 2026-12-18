import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  handleMcpRequest,
  SERVER_INSTRUCTIONS,
} from '../../server/mcp/handler';
import * as mcpTools from '../../server/mcp/tools';
import { LATEST_PROTOCOL_VERSION } from '../../server/mcp/protocol';
import approvedClaims from '../../content/approved-claims.json';
import { projects } from '../../src/data/portfolio';
import { requestMcp } from '../../src/features/agent-access/useMcpRequest';

type ToolContent = { type: string; text: string };
type ToolCallResult = {
  content: ToolContent[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

type SearchResult = { id: string; title: string; url: string };

let clientCounter = 0;

function post(
  body: unknown,
  headers: Record<string, string> = {},
  clientIp?: string
): Request {
  clientCounter += 1;
  return new Request('https://paprikaf.com/api/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      // A distinct address per request keeps the shared rate-limit map from
      // leaking between tests.
      'X-Forwarded-For': clientIp ?? `198.51.100.${clientCounter % 250}`,
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function rpc(method: string, params?: Record<string, unknown>, id = 1) {
  return { jsonrpc: '2.0', id, method, ...(params ? { params } : {}) };
}

async function callTool(
  name: string,
  args: Record<string, unknown> = {},
  clientIp?: string
): Promise<ToolCallResult> {
  const response = await handleMcpRequest(
    post(rpc('tools/call', { name, arguments: args }), {}, clientIp)
  );
  const payload = (await response.json()) as { result: ToolCallResult };
  return payload.result;
}

function textOf(result: ToolCallResult): string {
  return result.content.map((entry) => entry.text).join('\n');
}

describe('MCP transport', () => {
  it('negotiates a supported protocol version on initialize', async () => {
    const response = await handleMcpRequest(
      post(
        rpc('initialize', {
          protocolVersion: LATEST_PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: { name: 'test-client', version: '1.0.0' },
        })
      )
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('MCP-Protocol-Version')).toBe(
      LATEST_PROTOCOL_VERSION
    );

    const payload = (await response.json()) as {
      result: {
        protocolVersion: string;
        capabilities: Record<string, unknown>;
        serverInfo: { name: string };
        instructions: string;
      };
    };

    expect(payload.result.protocolVersion).toBe(LATEST_PROTOCOL_VERSION);
    expect(payload.result.capabilities).toHaveProperty('tools');
    expect(payload.result.capabilities).toHaveProperty('resources');
    expect(payload.result.capabilities).toHaveProperty('prompts');
    expect(payload.result.serverInfo.name).toBe('paprikaf');
    expect(payload.result.instructions).toContain('get_profile');
  });

  it('falls back to the latest version when the client asks for an unknown one', async () => {
    const response = await handleMcpRequest(
      post(rpc('initialize', { protocolVersion: '1999-01-01' }))
    );

    const payload = (await response.json()) as {
      result: { protocolVersion: string };
    };
    expect(payload.result.protocolVersion).toBe(LATEST_PROTOCOL_VERSION);
  });

  it('rejects an unsupported MCP-Protocol-Version header with 400', async () => {
    const response = await handleMcpRequest(
      post(rpc('ping'), { 'MCP-Protocol-Version': '1999-01-01' })
    );

    expect(response.status).toBe(400);
    const payload = (await response.json()) as { error: { code: number } };
    expect(payload.error.code).toBe(-32600);
  });

  it('answers GET and DELETE with 405 because it is stateless', async () => {
    for (const method of ['GET', 'DELETE']) {
      const response = await handleMcpRequest(
        new Request('https://paprikaf.com/api/mcp', { method })
      );
      expect(response.status).toBe(405);
      expect(response.headers.get('Allow')).toContain('POST');
    }
  });

  it('validates browser Origin headers on preflight and POST requests', async () => {
    const allowed = await handleMcpRequest(
      new Request('https://paprikaf.com/api/mcp', {
        method: 'OPTIONS',
        headers: { Origin: 'https://claude.ai' },
      })
    );

    expect(allowed.status).toBe(204);
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe(
      'https://claude.ai'
    );
    expect(allowed.headers.get('Vary')).toBe('Origin');

    const rejected = await handleMcpRequest(
      new Request('https://paprikaf.com/api/mcp', {
        method: 'POST',
        headers: {
          Origin: 'https://evil.example',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(rpc('ping')),
      })
    );
    expect(rejected.status).toBe(403);
  });

  it('allows only the exact configured deployment and branch origins and HTTP loopback', async () => {
    vi.stubEnv('VERCEL_URL', 'build-abc.vercel.app');
    vi.stubEnv('VERCEL_BRANCH_URL', 'branch-xyz.vercel.app');
    try {
      for (const Origin of [
        'https://build-abc.vercel.app',
        'https://branch-xyz.vercel.app',
        'http://[::1]:5173',
      ]) {
        const response = await handleMcpRequest(post(rpc('ping'), { Origin }));
        expect(response.status).toBe(200);
        expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
          Origin
        );
      }
      for (const Origin of [
        'https://other.vercel.app',
        'http://build-abc.vercel.app',
        'https://build-abc.vercel.app.evil.example',
        'http://localhost:5173/path',
      ]) {
        const response = await handleMcpRequest(post(rpc('ping'), { Origin }));
        expect(response.status).toBe(403);
        expect(response.headers.has('Access-Control-Allow-Origin')).toBe(false);
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('blocks loopback origins in production and requires application/json on POST', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    try {
      const loopback = await handleMcpRequest(
        post(rpc('ping'), { Origin: 'http://localhost:5173' })
      );
      expect(loopback.status).toBe(403);
    } finally {
      vi.unstubAllEnvs();
    }

    const wrongType = await handleMcpRequest(
      new Request('https://paprikaf.com/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(rpc('ping')),
      })
    );
    expect(wrongType.status).toBe(415);
  });

  it('rejects invalid envelopes and answers each invalid legacy member', async () => {
    const response = await handleMcpRequest(post({}));
    const invalid = { jsonrpc: '2.0', id: null, error: { code: -32600 } };
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject(invalid);
    const legacy = await handleMcpRequest(
      post([
        null,
        rpc('ping'),
        {},
        { jsonrpc: '2.0', method: 'notifications/initialized' },
        { ...rpc('ping'), id: null },
        { ...rpc('ping'), params: 1 },
        { jsonrpc: '2.0', id: 2, error: {} },
        { ...rpc('ping'), result: {} },
      ])
    );
    expect(await legacy.json()).toMatchObject([
      invalid,
      { id: 1, result: {} },
      invalid,
      invalid,
      invalid,
      invalid,
      invalid,
    ]);
  });

  it('acknowledges valid responses without answering them', async () => {
    const response = await handleMcpRequest(
      post([
        { jsonrpc: '2.0', id: 1, result: {} },
        { jsonrpc: '2.0', id: 2, error: { code: -32600, message: 'Invalid' } },
      ])
    );
    expect(response.status).toBe(202);
    expect(await response.text()).toBe('');
  });

  it('permits one metered call per legacy batch and keeps free lookups available', async () => {
    const compare = { name: 'compare_role', arguments: { roleText: 'short' } };
    const response = await handleMcpRequest(
      post([
        rpc('tools/call', compare, 1),
        rpc('tools/call', compare, 2),
        rpc('tools/call', { name: 'get_profile' }, 3),
      ])
    );
    expect(await response.json()).toMatchObject([
      { id: 1, result: { isError: true } },
      { id: 2, error: { code: -32600 } },
      { id: 3, result: { content: expect.any(Array) } },
    ]);
  });

  it('ends a stalled tool and skips remaining work at the shared batch deadline', async () => {
    const deadline = new AbortController();
    const timeout = vi
      .spyOn(AbortSignal, 'timeout')
      .mockReturnValue(deadline.signal);
    const tool = vi.spyOn(mcpTools, 'callTool').mockImplementationOnce(() => {
      queueMicrotask(() => deadline.abort());
      return new Promise(() => {});
    });
    try {
      const response = await handleMcpRequest(
        post([
          rpc('tools/call', { name: 'compare_role' }, 1),
          rpc('tools/call', { name: 'get_profile' }, 2),
        ])
      );
      expect(await response.json()).toMatchObject([
        { id: 1, error: { code: -32603 } },
        { id: 2, error: { code: -32603 } },
      ]);
      expect(timeout).toHaveBeenCalledOnce();
      expect(tool).toHaveBeenCalledOnce();
      expect(tool.mock.calls[0][2].aborted).toBe(true);
    } finally {
      tool.mockRestore();
      timeout.mockRestore();
    }
  });

  it('acknowledges a notification with 202 and no body', async () => {
    const response = await handleMcpRequest(
      post({ jsonrpc: '2.0', method: 'notifications/initialized' })
    );

    expect(response.status).toBe(202);
    expect(await response.text()).toBe('');
  });

  it('returns a parse error for invalid JSON', async () => {
    const response = await handleMcpRequest(post('{ not json'));

    expect(response.status).toBe(400);
    const payload = (await response.json()) as { error: { code: number } };
    expect(payload.error.code).toBe(-32700);
  });

  it('returns method not found for an unimplemented method', async () => {
    // A stateless server has no subscriptions to offer.
    const response = await handleMcpRequest(
      post(rpc('resources/subscribe', { uri: 'paprikaf://evidence/claims' }))
    );

    const payload = (await response.json()) as { error: { code: number } };
    expect(payload.error.code).toBe(-32601);
  });

  it('rejects JSON-RPC batches on 2025-06-18 and bounds legacy batches', async () => {
    const rejected = await handleMcpRequest(
      post([rpc('ping', undefined, 1), rpc('tools/list', undefined, 2)], {
        'MCP-Protocol-Version': '2025-06-18',
      })
    );
    expect(rejected.status).toBe(400);

    const legacy = await handleMcpRequest(
      post([rpc('ping', undefined, 1), rpc('tools/list', undefined, 2)], {
        'MCP-Protocol-Version': '2025-03-26',
      })
    );
    expect(legacy.status).toBe(200);
    const payload = (await legacy.json()) as Array<{ id: number }>;
    expect(Array.isArray(payload)).toBe(true);
    expect(payload).toHaveLength(2);
    expect(payload.map((entry) => entry.id)).toEqual([1, 2]);

    const oversizedBatch = Array.from({ length: 12 }, (_, i) =>
      rpc('ping', undefined, i + 1)
    );
    const tooMany = await handleMcpRequest(
      post(oversizedBatch, { 'MCP-Protocol-Version': '2025-03-26' })
    );
    expect(tooMany.status).toBe(400);
  });

  it('aborts oversized streamed bodies without buffering the full payload', async () => {
    let chunksPulled = 0;
    const chunk = new Uint8Array(16 * 1024).fill(97);
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksPulled += 1;
        if (chunksPulled > 20) {
          controller.close();
          return;
        }
        controller.enqueue(chunk);
      },
    });

    const request = new Request('https://paprikaf.com/api/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: stream,
      duplex: 'half',
    } as RequestInit);

    const response = await handleMcpRequest(request);
    expect(response.status).toBe(413);
    // MAX_REQUEST_BODY_BYTES is 50,176 bytes (~49 KiB), so pulling stops by chunk 4.
    expect(chunksPulled).toBeLessThan(6);
  });
});

describe('MCP tools', () => {
  it('lists read-only tools with input schemas', async () => {
    const response = await handleMcpRequest(post(rpc('tools/list')));
    const payload = (await response.json()) as {
      result: {
        tools: Array<{
          name: string;
          inputSchema: Record<string, unknown>;
          annotations: { readOnlyHint: boolean };
        }>;
      };
    };

    const names = payload.result.tools.map((tool) => tool.name);
    expect(names).toEqual([
      'get_profile',
      'search_work',
      'get_project',
      'compare_role',
      'search',
      'fetch',
    ]);

    for (const tool of payload.result.tools) {
      expect(tool.annotations.readOnlyHint).toBe(true);
      expect(tool.inputSchema.type).toBe('object');
    }
  });

  it('get_profile lists projects, capabilities, and next steps', async () => {
    const body = textOf(await callTool('get_profile'));

    expect(body).toContain('Ahmed Felfel');
    expect(body).toContain('(academy)');
    expect(body).toContain('Capabilities, by how much evidence backs them');
    expect(body).toContain('search_work');
  });

  it('keeps the get_profile entry point small enough to be cheap to call', async () => {
    // get_profile is the first call an agent makes. If it grows into a dump of
    // every claim it spends the agent's context before it knows the question.
    const body = textOf(await callTool('get_profile'));
    expect(body.length).toBeLessThan(4_000);
  });

  it('search_work finds claims by capability and returns source links', async () => {
    const body = textOf(await callTool('search_work', { query: 'MCP server' }));

    expect(body).toContain('claimId:');
    expect(body).toContain('https://');
    expect(body.toLowerCase()).toContain('mcp');
  });

  it('search_work says the site publishes nothing rather than denying experience', async () => {
    const body = textOf(
      await callTool('search_work', {
        query: 'zzzzqqq underwater basket weaving',
      })
    );

    expect(body).toContain('No approved public claim');
    expect(body).toContain('does not mean Ahmed lacks the experience');
  });

  it('search_work rejects an empty query', async () => {
    const result = await callTool('search_work', { query: '   ' });
    expect(result.isError).toBe(true);
  });

  it('get_project returns claims for a known project', async () => {
    const body = textOf(
      await callTool('get_project', { projectId: 'academy' })
    );

    expect(body).toContain('Builder Academy');
    expect(body).toContain('claimId: builder-academy-built');
  });

  it('serves structured, source-backed evidence for every portfolio selection', async () => {
    for (const { evidenceId } of projects) {
      const result = await callTool('get_project', { projectId: evidenceId });
      const expected = approvedClaims.claims.filter(
        (claim) => claim.projectId === evidenceId
      );
      expect(expected.length, evidenceId).toBeGreaterThan(0);
      expect(result.structuredContent).toMatchObject({
        projectId: evidenceId,
        provenance: expect.stringContaining('Provenance'),
        claims: expected.map(({ id, claim, caveats, sources }) => ({
          id,
          claim,
          caveats,
          sources,
        })),
      });
    }
  });

  it('retrieves Numedia through the inspector and the actual MCP handler', async () => {
    const fetcher = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input, init) => {
        expect(input).toBe('/api/mcp');
        return handleMcpRequest(
          new Request('https://paprikaf.com/api/mcp', init)
        );
      });
    try {
      const result = await requestMcp(new AbortController().signal, 'numedia');
      expect(result.evidence?.claims[0].claim).toContain('Payload CMS 3');
      expect(result.evidence?.claims[0].caveats.join(' ')).toContain('private');
      expect(JSON.parse(result.json!).result.structuredContent.projectId).toBe(
        'numedia'
      );
    } finally {
      fetcher.mockRestore();
    }
  });

  it('get_project names the known ids when asked for a missing one', async () => {
    const result = await callTool('get_project', { projectId: 'nope' });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('academy');
  });

  it('returns invalid params for an unknown tool', async () => {
    const response = await handleMcpRequest(
      post(rpc('tools/call', { name: 'unknown' }))
    );
    expect(await response.json()).toMatchObject({
      id: 1,
      error: { code: -32602 },
    });
  });
});

describe('compare_role', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects a role description under the minimum length', async () => {
    const result = await callTool('compare_role', { roleText: 'Too short.' });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('at least');
  });

  it('explains itself when the model is not configured', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    vi.stubEnv('AI_GATEWAY_API_KEY', '');
    vi.stubEnv('VERCEL_OIDC_TOKEN', '');

    const result = await callTool('compare_role', {
      roleText:
        'Build and own customer-facing product surfaces end to end. '.repeat(8),
    });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('search_work');
  });

  it('rate limits repeated calls from one client', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    vi.stubEnv('AI_GATEWAY_API_KEY', '');
    vi.stubEnv('VERCEL_OIDC_TOKEN', '');

    const roleText =
      'Build and own customer-facing product surfaces end to end. '.repeat(8);
    const clientIp = '203.0.113.77';
    const bodies: string[] = [];

    for (let attempt = 0; attempt < 7; attempt += 1) {
      bodies.push(
        textOf(await callTool('compare_role', { roleText }, clientIp))
      );
    }

    expect(bodies.some((body) => body.includes('rate limited'))).toBe(true);
    // The free lookups must stay available to a client that exhausted the quota.
    const stillFree = textOf(await callTool('get_profile', {}, clientIp));
    expect(stillFree).toContain('Ahmed Felfel');
  });
});

describe('MCP resources', () => {
  it('lists and reads the approved claim set', async () => {
    const listed = (await (
      await handleMcpRequest(post(rpc('resources/list')))
    ).json()) as { result: { resources: Array<{ uri: string }> } };

    expect(listed.result.resources[0]?.uri).toBe('paprikaf://evidence/claims');

    const read = (await (
      await handleMcpRequest(
        post(rpc('resources/read', { uri: 'paprikaf://evidence/claims' }))
      )
    ).json()) as { result: { contents: Array<{ text: string }> } };

    const parsed = JSON.parse(read.result.contents[0].text) as {
      claims: unknown[];
    };
    expect(parsed.claims.length).toBe(approvedClaims.claims.length);
  });

  it('rejects an unknown resource uri', async () => {
    const response = await handleMcpRequest(
      post(rpc('resources/read', { uri: 'paprikaf://secrets' }))
    );

    const payload = (await response.json()) as { error: { code: number } };
    expect(payload.error.code).toBe(-32002);
  });
});

describe('MCP prompts', () => {
  type PromptList = {
    result: {
      prompts: Array<{ name: string; title: string; arguments: unknown[] }>;
    };
  };
  type PromptGet = {
    result: {
      messages: Array<{
        role: string;
        content: { type: string; text: string };
      }>;
    };
  };

  it('lists argument-free prompts, because Claude Code splits arguments on whitespace', async () => {
    const payload = (await (
      await handleMcpRequest(post(rpc('prompts/list')))
    ).json()) as PromptList;

    expect(payload.result.prompts.map((prompt) => prompt.name)).toEqual([
      'overview',
      'check_fit',
    ]);
    for (const prompt of payload.result.prompts) {
      expect(prompt.title.length).toBeGreaterThan(0);
      expect(prompt.arguments).toEqual([]);
    }
  });

  it('returns a single user message that names the tools to call', async () => {
    const overview = (await (
      await handleMcpRequest(post(rpc('prompts/get', { name: 'overview' })))
    ).json()) as PromptGet;
    const checkFit = (await (
      await handleMcpRequest(post(rpc('prompts/get', { name: 'check_fit' })))
    ).json()) as PromptGet;

    expect(overview.result.messages).toHaveLength(1);
    expect(overview.result.messages[0].role).toBe('user');
    expect(overview.result.messages[0].content.text).toContain('get_profile');
    expect(checkFit.result.messages[0].content.text).toContain('compare_role');
  });

  it('rejects an unknown prompt with invalid params', async () => {
    const payload = (await (
      await handleMcpRequest(post(rpc('prompts/get', { name: 'hire_him' })))
    ).json()) as { error: { code: number; message: string } };

    expect(payload.error.code).toBe(-32602);
    expect(payload.error.message).toContain('overview');
  });
});

describe('server instructions', () => {
  it('keeps the rules against overclaiming inside the first 512 characters', () => {
    // ChatGPT asks for the first 512 characters to stand on their own.
    const head = SERVER_INSTRUCTIONS.slice(0, 512);

    expect(head).toContain('do not conclude that Ahmed lacks the');
    expect(head).toContain('respect every caveat');
    expect(head).toContain('get_profile');
  });
});

describe('public-only guarantee', () => {
  it('never serves a claim that is not marked public', async () => {
    for (const claim of approvedClaims.claims) {
      expect(claim.public).toBe(true);
    }
  });

  it('only emits https source urls', async () => {
    const body = textOf(await callTool('get_profile'));
    const urls = body.match(/https?:\/\/[^\s)]+/g) ?? [];

    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith('https://')).toBe(true);
    }
  });
});

describe('ChatGPT compatibility', () => {
  // ChatGPT's deep research and company-knowledge modes retrieve only through
  // a `search` + `fetch` pair with OpenAI's exact result shape. Getting any of
  // this wrong makes the connector silently return nothing.
  it('declares search and fetch with an output schema', async () => {
    const response = await handleMcpRequest(post(rpc('tools/list')));
    const payload = (await response.json()) as {
      result: {
        tools: Array<{
          name: string;
          inputSchema: { properties: Record<string, unknown> };
          outputSchema?: Record<string, unknown>;
        }>;
      };
    };

    const search = payload.result.tools.find((tool) => tool.name === 'search');
    const fetchTool = payload.result.tools.find(
      (tool) => tool.name === 'fetch'
    );

    expect(Object.keys(search?.inputSchema.properties ?? {})).toEqual([
      'query',
    ]);
    expect(Object.keys(fetchTool?.inputSchema.properties ?? {})).toEqual([
      'id',
    ]);
    expect(search?.outputSchema).toBeDefined();
    expect(fetchTool?.outputSchema).toBeDefined();
  });

  it('returns search results as both structuredContent and a JSON string', async () => {
    const result = await callTool('search', { query: 'MCP server' });

    const structured = result.structuredContent as { results: SearchResult[] };
    expect(structured.results.length).toBeGreaterThan(0);

    // OpenAI requires the same value twice; clients read one or the other.
    const duplicated = JSON.parse(result.content[0].text) as {
      results: SearchResult[];
    };
    expect(duplicated).toEqual(structured);

    for (const entry of structured.results) {
      expect(Object.keys(entry).sort()).toEqual(['id', 'title', 'url']);
      expect(entry.url.startsWith('https://')).toBe(true);
    }
  });

  it('returns an empty result set rather than an error for a miss', async () => {
    const result = await callTool('search', { query: 'zzzzqqq qqqxxxnnn' });

    expect(result.isError).toBeUndefined();
    expect(
      (result.structuredContent as { results: SearchResult[] }).results
    ).toHaveLength(0);

    // Symbol-heavy queries like C++ or C# must never fabricate unrelated claims.
    for (const symbolQuery of ['C++', 'C#', 'a']) {
      const symbolSearch = await callTool('search', { query: symbolQuery });
      expect(
        (symbolSearch.structuredContent as { results: SearchResult[] }).results,
        symbolQuery
      ).toHaveLength(0);
    }
  });

  it('fetches every id that search hands back', async () => {
    const search = await callTool('search', { query: 'zero to one' });
    const results = (search.structuredContent as { results: SearchResult[] })
      .results;

    expect(results.length).toBeGreaterThan(0);

    for (const entry of results) {
      const fetched = await callTool('fetch', { id: entry.id });
      const document = fetched.structuredContent as {
        id: string;
        title: string;
        text: string;
        url: string;
      };

      expect(document.id).toBe(entry.id);
      expect(document.text.length).toBeGreaterThan(0);
      expect(document.url.startsWith('https://')).toBe(true);
      expect(JSON.parse(fetched.content[0].text)).toEqual(document);
    }
  });

  it('fetches a project id and the profile overview', async () => {
    const project = await callTool('fetch', { id: 'academy' });
    expect((project.structuredContent as { text: string }).text).toContain(
      'Builder Academy'
    );

    const profile = await callTool('fetch', { id: 'profile' });
    expect((profile.structuredContent as { text: string }).text).toContain(
      'Ahmed Felfel'
    );
  });

  it('reports an unknown id instead of inventing a document', async () => {
    const result = await callTool('fetch', { id: 'not-a-real-record' });

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('search');
  });
});
