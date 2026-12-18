import { withinDeadline } from '../deadline.js';
import { readBoundedBody } from '../role-fit/body.js';
import { approvedEvidence } from '../role-fit/evidence.js';
import { createFitRateLimiter } from '../role-fit/rate-limit.js';
import {
  MAX_REQUEST_BODY_BYTES,
  MAX_ROLE_TEXT_LENGTH,
  MIN_ROLE_TEXT_LENGTH,
  sanitizeRoleText,
} from '../role-fit/validation.js';
import { evidenceMeta } from './profile.js';
import {
  DEFAULT_PROTOCOL_VERSION,
  failure,
  isProtocolVersionSupported,
  JsonRpcErrorCode,
  negotiateProtocolVersion,
  parseMessage,
  success,
  type JsonRpcRequest,
  type JsonRpcResponse,
} from './protocol.js';
import { findPrompt, PROMPT_DEFINITIONS } from './prompts.js';
import { callTool, findTool, TOOL_DEFINITIONS, toolError } from './tools.js';

const SERVER_NAME = 'paprikaf';
const SERVER_VERSION = '1.0.0';
const SITE_URL = 'https://paprikaf.com';
const MAX_LEGACY_BATCH_SIZE = 10;
const LEGACY_BATCH_TIMEOUT_MS = 25_000;

const ALLOWED_BROWSER_ORIGINS = new Set([
  'https://paprikaf.com',
  'https://www.paprikaf.com',
  'https://claude.ai',
  'https://chatgpt.com',
  'https://chat.openai.com',
]);

function isAllowedBrowserOrigin(origin: string): boolean {
  if (ALLOWED_BROWSER_ORIGINS.has(origin)) return true;
  const previews = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL];
  if (previews.some((host) => host && origin === `https://${host}`))
    return true;

  if (process.env.VERCEL_ENV === 'production') {
    return false;
  }

  try {
    const parsed = new URL(origin);
    return (
      parsed.origin === origin &&
      parsed.protocol === 'http:' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)
    );
  } catch {
    return false;
  }
}

function buildCorsHeaders(
  allowedOrigin: string | null
): Record<string, string> {
  return {
    ...(allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin } : {}),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID',
    'Access-Control-Expose-Headers': 'MCP-Protocol-Version, Mcp-Session-Id',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

/**
 * Independent from the /api/fit limiter so a busy website cannot lock agents
 * out, and a busy agent cannot lock the website out. Only `compare_role`
 * consumes it; the evidence lookups are free and served from memory.
 */
const takeMcpRateLimit = createFitRateLimiter();

/**
 * The rules come before the tool order. ChatGPT's developer-mode guide asks for
 * the first 512 characters to stand on their own, and a client that truncates
 * should keep the part that stops it overclaiming, not the part it could work
 * out from the tool descriptions.
 */
export const SERVER_INSTRUCTIONS = [
  'Answers questions about Ahmed Felfel, a product engineer in Montréal, using',
  'only claims and links he has published on paprikaf.com.',
  '',
  'Cite the source links you get back. When a tool finds no match, say the',
  'site publishes no evidence for it; do not conclude that Ahmed lacks the',
  'experience. Do not infer ownership, seniority, metrics, or outcomes beyond',
  'what a claim states, and respect every caveat.',
  '',
  'Call get_profile first to see which projects have public evidence. Use',
  'search_work for a capability or technology, get_project for one project,',
  'and compare_role to check a job description against the evidence.',
].join('\n');

function jsonHeaders(
  protocolVersion: string,
  allowedOrigin: string | null
): Record<string, string> {
  return {
    ...buildCorsHeaders(allowedOrigin),
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'MCP-Protocol-Version': protocolVersion,
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  protocolVersion: string,
  allowedOrigin: string | null,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...jsonHeaders(protocolVersion, allowedOrigin),
      ...extraHeaders,
    },
  });
}

function requestedProtocolVersion(request: Request): string | null {
  return request.headers.get('mcp-protocol-version');
}

function handleInitialize(message: JsonRpcRequest): JsonRpcResponse {
  const requested = message.params?.protocolVersion;
  const protocolVersion = negotiateProtocolVersion(requested);

  return success(message.id, {
    protocolVersion,
    capabilities: {
      tools: { listChanged: false },
      resources: { listChanged: false, subscribe: false },
      prompts: { listChanged: false },
    },
    serverInfo: {
      name: SERVER_NAME,
      title: 'Ahmed Felfel — public work',
      version: SERVER_VERSION,
      websiteUrl: SITE_URL,
    },
    instructions: SERVER_INSTRUCTIONS,
  });
}

function handleToolsList(message: JsonRpcRequest): JsonRpcResponse {
  return success(message.id, {
    tools: TOOL_DEFINITIONS.map((tool) => ({
      name: tool.name,
      title: tool.title,
      description: tool.description,
      inputSchema: tool.inputSchema,
      ...(tool.outputSchema ? { outputSchema: tool.outputSchema } : {}),
      annotations: {
        title: tool.title,
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: tool.metered,
      },
    })),
  });
}

function handleResourcesList(message: JsonRpcRequest): JsonRpcResponse {
  const meta = evidenceMeta();

  return success(message.id, {
    resources: [
      {
        uri: 'paprikaf://evidence/claims',
        name: 'approved-claims',
        title: `Approved public claims (${meta.version})`,
        description:
          'Every public claim about Ahmed Felfel’s work, with source links, ' +
          'provenance, and caveats. This is the corpus every tool reads from.',
        mimeType: 'application/json',
      },
    ],
  });
}

function handleResourcesRead(message: JsonRpcRequest): JsonRpcResponse {
  const uri = message.params?.uri;

  if (typeof uri !== 'string') {
    return failure(
      message.id,
      JsonRpcErrorCode.InvalidParams,
      'resources/read requires a URI.'
    );
  }

  if (uri !== 'paprikaf://evidence/claims') {
    return failure(
      message.id,
      JsonRpcErrorCode.ResourceNotFound,
      `Unknown resource "${String(uri)}". Known: paprikaf://evidence/claims.`
    );
  }

  return success(message.id, {
    contents: [
      {
        uri: 'paprikaf://evidence/claims',
        mimeType: 'application/json',
        text: JSON.stringify(approvedEvidence, null, 2),
      },
    ],
  });
}

function handlePromptsList(message: JsonRpcRequest): JsonRpcResponse {
  return success(message.id, {
    prompts: PROMPT_DEFINITIONS.map((prompt) => ({
      name: prompt.name,
      title: prompt.title,
      description: prompt.description,
      arguments: [],
    })),
  });
}

function handlePromptsGet(message: JsonRpcRequest): JsonRpcResponse {
  const name = message.params?.name;
  const prompt = typeof name === 'string' ? findPrompt(name) : undefined;

  if (!prompt) {
    return failure(
      message.id,
      JsonRpcErrorCode.InvalidParams,
      `Unknown prompt "${String(name)}". Known: ${PROMPT_DEFINITIONS.map(
        (definition) => definition.name
      ).join(', ')}.`
    );
  }

  return success(message.id, {
    description: prompt.description,
    messages: [{ role: 'user', content: { type: 'text', text: prompt.text } }],
  });
}

type DispatchContext = {
  request: Request;
  signal: AbortSignal;
  usedMeteredTool: boolean;
};

async function handleToolsCall(
  message: JsonRpcRequest,
  context: DispatchContext
): Promise<JsonRpcResponse> {
  const name = message.params?.name;
  const rawArgs = message.params?.arguments;

  if (typeof name !== 'string') {
    return failure(
      message.id,
      JsonRpcErrorCode.InvalidParams,
      'tools/call requires a "name" string.'
    );
  }

  const tool = findTool(name);

  if (!tool) {
    return failure(
      message.id,
      JsonRpcErrorCode.InvalidParams,
      `Unknown tool "${name}". Available tools: ${TOOL_DEFINITIONS.map(
        (definition) => definition.name
      ).join(', ')}.`
    );
  }

  if (
    rawArgs !== undefined &&
    (typeof rawArgs !== 'object' || rawArgs === null || Array.isArray(rawArgs))
  ) {
    return failure(
      message.id,
      JsonRpcErrorCode.InvalidParams,
      'tools/call "arguments" must be a JSON object.'
    );
  }

  const args = (rawArgs as Record<string, unknown> | undefined) ?? {};

  if (tool.metered) {
    if (context.usedMeteredTool) {
      return failure(
        message.id,
        JsonRpcErrorCode.InvalidRequest,
        'Only one metered tool call is allowed per batch.'
      );
    }
    context.usedMeteredTool = true;

    // Only debit the rate limit for well-formed inputs so empty/short calls
    // do not burn the visitor's quota before reaching the model boundary.
    const roleLength =
      typeof args.roleText === 'string'
        ? sanitizeRoleText(args.roleText).length
        : 0;
    if (
      roleLength >= MIN_ROLE_TEXT_LENGTH &&
      roleLength <= MAX_ROLE_TEXT_LENGTH
    ) {
      const decision = takeMcpRateLimit(context.request);
      if (!decision.allowed) {
        return success(
          message.id,
          toolError(
            `This tool is rate limited. Try again in about ${Math.ceil(
              decision.retryAfterSeconds / 60
            )} minutes, or read the published evidence with search_work and ` +
              'get_project, which are not limited.'
          ) as unknown as Record<string, unknown>
        );
      }
    }
  }

  const result = await callTool(name, args, context.signal);
  return success(message.id, result as unknown as Record<string, unknown>);
}

async function dispatch(
  message: JsonRpcRequest,
  context: DispatchContext
): Promise<JsonRpcResponse> {
  switch (message.method) {
    case 'initialize':
      return handleInitialize(message);
    case 'ping':
      return success(message.id, {});
    case 'tools/list':
      return handleToolsList(message);
    case 'tools/call':
      return handleToolsCall(message, context);
    case 'resources/list':
      return handleResourcesList(message);
    case 'resources/read':
      return handleResourcesRead(message);
    case 'resources/templates/list':
      return success(message.id, { resourceTemplates: [] });
    case 'prompts/list':
      return handlePromptsList(message);
    case 'prompts/get':
      return handlePromptsGet(message);
    default:
      return failure(
        message.id,
        JsonRpcErrorCode.MethodNotFound,
        `This server does not implement "${message.method}".`
      );
  }
}

function methodNotAllowed(
  protocolVersion: string,
  allowedOrigin: string | null,
  reason: string
): Response {
  return jsonResponse(
    failure(null, JsonRpcErrorCode.InvalidRequest, reason),
    405,
    protocolVersion,
    allowedOrigin,
    { Allow: 'POST, OPTIONS' }
  );
}

export async function handleMcpRequest(request: Request): Promise<Response> {
  const originHeader = request.headers.get('origin');
  let allowedOrigin: string | null = null;

  // Per the MCP 2025-06-18 Streamable HTTP spec, validate browser Origin
  // headers explicitly while permitting origin-less CLI and server clients.
  if (originHeader !== null) {
    if (!isAllowedBrowserOrigin(originHeader)) {
      return jsonResponse(
        failure(
          null,
          JsonRpcErrorCode.InvalidRequest,
          'Origin is not allowed by this MCP endpoint.'
        ),
        403,
        DEFAULT_PROTOCOL_VERSION,
        null
      );
    }
    allowedOrigin = originHeader;
  }

  const headerVersion = requestedProtocolVersion(request);

  if (headerVersion !== null && !isProtocolVersionSupported(headerVersion)) {
    return jsonResponse(
      failure(
        null,
        JsonRpcErrorCode.InvalidRequest,
        `Unsupported MCP-Protocol-Version "${headerVersion}".`
      ),
      400,
      DEFAULT_PROTOCOL_VERSION,
      allowedOrigin
    );
  }

  const protocolVersion = headerVersion ?? DEFAULT_PROTOCOL_VERSION;

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(allowedOrigin),
    });
  }

  // Stateless and read-only: there is no server-initiated stream to open and no
  // session to delete, so both are 405 exactly as the transport spec allows.
  if (request.method === 'GET') {
    return methodNotAllowed(
      protocolVersion,
      allowedOrigin,
      'This MCP endpoint is stateless and does not offer an SSE stream. POST ' +
        'JSON-RPC messages instead.'
    );
  }

  if (request.method === 'DELETE') {
    return methodNotAllowed(
      protocolVersion,
      allowedOrigin,
      'This MCP endpoint does not use sessions, so there is nothing to delete.'
    );
  }

  if (request.method !== 'POST') {
    return methodNotAllowed(
      protocolVersion,
      allowedOrigin,
      `${request.method} is not supported by this MCP endpoint.`
    );
  }

  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.startsWith('application/json')) {
    return jsonResponse(
      failure(
        null,
        JsonRpcErrorCode.InvalidRequest,
        'Use an application/json request body.'
      ),
      415,
      protocolVersion,
      allowedOrigin
    );
  }

  const body = await readBoundedBody(request, MAX_REQUEST_BODY_BYTES);

  if (body === null) {
    return jsonResponse(
      failure(null, JsonRpcErrorCode.InvalidRequest, 'Request body too large.'),
      413,
      protocolVersion,
      allowedOrigin
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body) as unknown;
  } catch {
    return jsonResponse(
      failure(null, JsonRpcErrorCode.ParseError, 'Invalid JSON.'),
      400,
      protocolVersion,
      allowedOrigin
    );
  }

  const batch: unknown[] | null = Array.isArray(payload) ? payload : null;
  if (batch) {
    // MCP 2025-06-18 removed JSON-RPC batching; older revisions stay bounded.
    if (protocolVersion === '2025-06-18') {
      return jsonResponse(
        failure(
          null,
          JsonRpcErrorCode.InvalidRequest,
          'JSON-RPC batches are not supported under MCP-Protocol-Version 2025-06-18.'
        ),
        400,
        protocolVersion,
        allowedOrigin
      );
    }

    if (batch.length > MAX_LEGACY_BATCH_SIZE) {
      return jsonResponse(
        failure(
          null,
          JsonRpcErrorCode.InvalidRequest,
          `JSON-RPC batch exceeds maximum of ${MAX_LEGACY_BATCH_SIZE} messages.`
        ),
        400,
        protocolVersion,
        allowedOrigin
      );
    }
  }

  const incoming = batch ?? [payload];

  if (incoming.length === 0) {
    return jsonResponse(
      failure(null, JsonRpcErrorCode.InvalidRequest, 'Empty JSON-RPC batch.'),
      400,
      protocolVersion,
      allowedOrigin
    );
  }

  const signal = batch
    ? AbortSignal.any([
        request.signal,
        AbortSignal.timeout(LEGACY_BATCH_TIMEOUT_MS),
      ])
    : request.signal;
  const responses: JsonRpcResponse[] = [];
  const context: DispatchContext = { request, signal, usedMeteredTool: false };

  for (const item of incoming) {
    const entry = parseMessage(item);
    if (entry.kind === 'invalid') {
      const error = failure(
        null,
        JsonRpcErrorCode.InvalidRequest,
        'Invalid JSON-RPC request.'
      );
      if (!batch)
        return jsonResponse(error, 400, protocolVersion, allowedOrigin);
      responses.push(error);
      continue;
    }
    if (entry.kind !== 'request') continue;

    const { message } = entry;
    try {
      responses.push(
        await withinDeadline(signal, () => dispatch(message, context))
      );
    } catch (error) {
      if (signal.aborted) {
        responses.push(
          failure(
            message.id,
            JsonRpcErrorCode.InternalError,
            'Request cancelled or timed out.'
          )
        );
        continue;
      }
      // Log only method and error class — never visitor payloads or arguments.
      console.error(
        JSON.stringify({
          event: 'mcp_dispatch_error',
          method: message.method,
          errorName: error instanceof Error ? error.name : 'UnknownError',
        })
      );
      responses.push(
        failure(
          message.id,
          JsonRpcErrorCode.InternalError,
          'The server could not complete this request.'
        )
      );
    }
  }

  // Notifications and responses carry nothing to answer.
  if (responses.length === 0) {
    return new Response(null, {
      status: 202,
      headers: {
        ...buildCorsHeaders(allowedOrigin),
        'MCP-Protocol-Version': protocolVersion,
      },
    });
  }

  // An initialize response must carry the version it negotiated, not the one
  // the client guessed in the header.
  const initializeResponse = responses.find(
    (response) => 'result' in response && 'protocolVersion' in response.result
  );
  const responseVersion =
    initializeResponse && 'result' in initializeResponse
      ? String(initializeResponse.result.protocolVersion)
      : protocolVersion;

  return jsonResponse(
    batch ? responses : responses[0],
    200,
    responseVersion,
    allowedOrigin
  );
}
