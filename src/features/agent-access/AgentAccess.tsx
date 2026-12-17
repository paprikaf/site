import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
} from 'lucide-react';

import { AGENT_WAYS, DEFAULT_AGENT_WAY, type AgentWayId } from './ways';

import { useMcpRequest } from './useMcpRequest';

function LivePing() {
  const { busy, result, run } = useMcpRequest();
  return (
    <>
      <button
        type="button"
        className="agent-access__action agent-access__ping"
        aria-disabled={busy}
        onClick={() => void run()}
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
        {busy ? 'Pinging the MCP server.' : result?.summary}
      </span>
      {result?.json && (
        <details className="agent-access__response">
          <summary>
            <span>{result.summary}</span>
            <span className="agent-access__inspect">
              View JSON <ChevronRight aria-hidden="true" />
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

function CopyAction({ text }: { text: string }) {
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
    if (button.current) setFeedback('copied');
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
        <span className="icon-swap" aria-hidden="true">
          <Copy data-visible={!copied} />
          <Check data-visible={copied} />
        </span>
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

export function AgentAccess() {
  const [open, setOpen] = useState(false);
  return (
    <div className="agent-disclosure" id="ask-your-ai">
      <button
        type="button"
        id="agent-label"
        aria-expanded={open}
        aria-controls="agent-console"
        onClick={() => setOpen(!open)}
      >
        <ChevronRight aria-hidden="true" /> For agents
      </button>
      <div id="agent-console" inert={!open} data-open={open}>
        <div>
          <AgentConsole active={open} />
        </div>
      </div>
    </div>
  );
}

function AgentConsole({ active }: { active: boolean }) {
  const [way, setWay] = useState<AgentWayId>(DEFAULT_AGENT_WAY);
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<AgentWayId, HTMLButtonElement>());
  const [indicator, setIndicator] = useState<{
    x: number;
    y: number;
    w: number;
  } | null>(null);

  useLayoutEffect(() => {
    const list = tabListRef.current;
    const sync = () => {
      const current = tabRefs.current.get(way);
      if (!current) return;
      setIndicator({
        x: current.offsetLeft,
        y: current.offsetTop + current.offsetHeight,
        w: current.offsetWidth,
      });
    };
    sync();
    if (!list || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    return () => observer.disconnect();
  }, [way, active]);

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
    setWay(nextId);
    tabRefs.current.get(nextId)?.focus();
  }

  return (
    <div className="agent-access">
      <div className="agent-access__header">
        <div
          ref={tabListRef}
          className="agent-access__tabs"
          role="tablist"
          aria-labelledby="agent-label"
          data-ready={indicator !== null}
          style={
            indicator
              ? ({
                  '--tab-x': `${indicator.x}px`,
                  '--tab-y': `${indicator.y}px`,
                  '--tab-w': `${indicator.w}px`,
                } as CSSProperties)
              : undefined
          }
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
              onClick={() => setWay(id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {label}
            </button>
          ))}
          <span
            className="agent-access__indicator"
            aria-hidden="true"
            data-visible={indicator !== null}
          />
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
                <CopyAction text={text} />
                {active && id === 'mcp' && <LivePing />}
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
