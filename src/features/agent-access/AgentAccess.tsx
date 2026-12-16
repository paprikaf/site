import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
} from 'lucide-react';

import { AGENT_WAYS, MCP_PATH, type AgentWayId } from './ways';

type PingResult = { summary: string; json?: string };

async function requestTools(signal: AbortSignal): Promise<PingResult> {
  const start = performance.now();
  const response = await fetch(MCP_PATH, {
    method: 'POST',
    headers: {
      Accept: 'application/json, text/event-stream',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    signal,
  });
  const body = await response.text();
  const elapsed = Math.round(performance.now() - start);
  const reason = response.statusText || (response.status === 200 ? 'OK' : '');
  const http = `${response.status} ${reason}`.trimEnd();
  const timing = `${http} · ${elapsed} ms`;

  try {
    const rpc = JSON.parse(body);
    const tools = rpc?.result?.tools;
    const valid =
      response.ok &&
      rpc?.jsonrpc === '2.0' &&
      rpc.id === 1 &&
      Array.isArray(tools);
    return {
      summary: valid
        ? `${timing} · ${tools.length} ${tools.length === 1 ? 'tool' : 'tools'}`
        : `${timing} · Tool list unavailable`,
      json: JSON.stringify(rpc, null, 2),
    };
  } catch {
    return { summary: `${http} · Live MCP unavailable here.` };
  }
}

function LivePing() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PingResult | null>(null);
  const pending = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    []
  );

  async function ping() {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    setResult(null);
    setBusy(true);
    try {
      const next = await requestTools(controller.signal);
      if (pending.current === controller) setResult(next);
    } catch {
      if (pending.current === controller) {
        setResult({
          summary: controller.signal.aborted
            ? 'The request timed out. Try again.'
            : 'Couldn’t reach the MCP endpoint. Try again.',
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

  return (
    <>
      <button
        type="button"
        className="agent-access__action agent-access__ping"
        aria-disabled={busy}
        onClick={() => void ping()}
      >
        <Activity aria-hidden="true" />
        {busy ? 'Pinging…' : 'Ping live'}
      </button>
      <span
        role="status"
        className={
          result && !result.json ? 'agent-access__feedback' : 'sr-only'
        }
      >
        {busy ? 'Contacting the MCP endpoint.' : result?.summary}
      </span>
      {result?.json && (
        <details className="agent-access__response">
          <summary>
            <span>{result.summary}</span>
            <span className="agent-access__inspect">
              Inspect JSON <ChevronRight aria-hidden="true" />
            </span>
          </summary>
          <pre tabIndex={0} aria-label="JSON response">
            <code>{result.json}</code>
          </pre>
        </details>
      )}
    </>
  );
}

function CopyAction({ text, onCopy }: { text: string; onCopy: () => void }) {
  const [feedback, setFeedback] = useState<'idle' | 'copied' | 'manual'>(
    'idle'
  );
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (feedback === 'idle') return;
    const timer = window.setTimeout(
      () => setFeedback('idle'),
      feedback === 'copied' ? 1800 : 6000
    );
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (button.current) setFeedback('manual');
      return;
    }
    if (button.current) {
      setFeedback('copied');
      onCopy();
    }
  }

  const copied = feedback === 'copied';
  return (
    <>
      <button
        ref={button}
        type="button"
        className="agent-access__action agent-access__copy"
        data-copied={copied}
        onClick={() => void copy()}
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <span
        role="status"
        className={feedback === 'manual' ? 'agent-access__feedback' : 'sr-only'}
      >
        {copied && 'Copied to clipboard.'}
        {feedback === 'manual' && 'Select the text and copy it manually.'}
      </span>
    </>
  );
}

export function AgentAccess({
  way,
  onWayChange,
  onCopy,
}: {
  way: AgentWayId;
  onWayChange: (next: AgentWayId) => void;
  onCopy: () => void;
}) {
  const tabRefs = useRef(new Map<AgentWayId, HTMLButtonElement>());

  function handleKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    const count = AGENT_WAYS.length;
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = (index + 1) % count;
        break;
      case 'ArrowLeft':
        next = (index + count - 1) % count;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = count - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextId = AGENT_WAYS[next].id;
    onWayChange(nextId);
    tabRefs.current.get(nextId)?.focus();
  }

  return (
    <div className="agent-access" id="ask-your-ai">
      <div className="agent-access__header">
        <span id="agent-label" className="agent-access__label">
          For agents
        </span>
        <div
          className="agent-access__tabs"
          role="tablist"
          aria-labelledby="agent-label"
        >
          {AGENT_WAYS.map(({ id, label }, index) => (
            <button
              key={id}
              ref={(node) => {
                if (node) tabRefs.current.set(id, node);
                else tabRefs.current.delete(id);
              }}
              type="button"
              role="tab"
              id={`agent-tab-${id}`}
              aria-selected={id === way}
              aria-controls={`agent-panel-${id}`}
              tabIndex={id === way ? 0 : -1}
              onClick={() => onWayChange(id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {AGENT_WAYS.map(({ id, text, note }) => (
        <div
          key={id}
          role="tabpanel"
          id={`agent-panel-${id}`}
          aria-labelledby={`agent-tab-${id}`}
          hidden={way !== id}
        >
          {way === id && (
            <>
              <div className="agent-access__console" data-mcp={id === 'mcp'}>
                <code className="agent-access__command" tabIndex={0}>
                  {text}
                </code>
                <CopyAction text={text} onCopy={onCopy} />
                {id === 'mcp' && <LivePing />}
              </div>
              {note && (
                <a
                  className="agent-access__note"
                  href={note.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {note.label} <ArrowUpRight aria-hidden="true" />
                </a>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * Light catching the sunglasses. It runs once on load and again whenever the
 * visitor switches or copies a line, so the portrait answers the row beside it.
 * The mask is two ellipses measured off the lenses in avatar.webp, in the 4:5
 * crop the portrait uses at every width.
 */
export function PortraitGlint({ pulse }: { pulse: number }) {
  return (
    <span
      key={pulse}
      className={
        pulse === 0 ? 'portrait-glint portrait-glint--intro' : 'portrait-glint'
      }
      aria-hidden="true"
    />
  );
}
