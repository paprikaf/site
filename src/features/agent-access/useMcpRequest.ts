import { useEffect, useRef, useState } from 'react';
import { isEvidence } from '@/features/role-fit/evidence';
import type { FitEvidence } from '@/features/role-fit/types';
import { MCP_PATH } from './ways';

type McpResponse = {
  summary: string;
  json?: string;
  evidence?: { claims: FitEvidence[]; provenance: string };
};

export async function requestMcp(
  signal: AbortSignal,
  projectId?: string
): Promise<McpResponse> {
  const start = performance.now();
  const request = projectId
    ? {
        method: 'tools/call',
        params: { name: 'get_project', arguments: { projectId } },
      }
    : { method: 'tools/list' };
  const response = await fetch(MCP_PATH, {
    method: 'POST',
    headers: {
      Accept: 'application/json, text/event-stream',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, ...request }),
    signal,
  });
  const body = await response.text();
  const elapsed = Math.round(performance.now() - start);
  const timing = `${response.status} ${response.statusText} · ${elapsed} ms`;
  try {
    const rpc = JSON.parse(body);
    const json = JSON.stringify(rpc, null, 2);
    const result = rpc?.result;
    if (
      response.ok &&
      rpc?.jsonrpc === '2.0' &&
      rpc.id === 1 &&
      result &&
      !result.isError
    ) {
      if (!projectId && Array.isArray(result.tools)) {
        const count = result.tools.length;
        return {
          json,
          summary: `${timing} · ${count} ${count === 1 ? 'tool' : 'tools'}`,
        };
      }
      const evidence = result.structuredContent;
      if (
        projectId &&
        evidence?.projectId === projectId &&
        typeof evidence.provenance === 'string' &&
        Array.isArray(evidence.claims) &&
        evidence.claims.length &&
        evidence.claims.every(isEvidence)
      ) {
        const count = evidence.claims.length;
        return {
          json,
          evidence,
          summary: `${timing} · ${count} ${count === 1 ? 'claim' : 'claims'}`,
        };
      }
    }
    return {
      json,
      summary: `${timing} · ${projectId ? 'Project evidence' : 'Tool list'} unavailable. Try again.`,
    };
  } catch {
    return { summary: `${timing} · MCP unavailable. Try again.` };
  }
}

export function useMcpRequest(projectId?: string) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<McpResponse | null>(null);
  const pending = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    []
  );

  async function run() {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    setResult(null);
    setBusy(true);
    try {
      const next = await requestMcp(controller.signal, projectId);
      if (pending.current === controller) setResult(next);
    } catch {
      if (pending.current === controller) {
        setResult({
          summary: controller.signal.aborted
            ? 'Request timed out. Try again.'
            : 'Unable to reach the MCP server. Try again.',
        });
      }
    } finally {
      window.clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return { busy, result, run };
}
