import { ChevronRight } from 'lucide-react';
import { BusyLabel } from '@/components/BusyLabel';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { PROVENANCE_LABELS } from '@/features/role-fit/evidence';
import { projects } from '@/data/portfolio';
import { useMcpRequest } from '@/features/agent-access/useMcpRequest';

function EvidenceRequest({ projectId }: { projectId: string }) {
  const { run, result, busy } = useMcpRequest(projectId);
  return (
    <>
      <button
        className="mcp-run ink-action"
        type="button"
        aria-disabled={busy}
        aria-busy={busy}
        onClick={() => void run()}
      >
        <BusyLabel busy={busy} pending="Inspecting…">
          Inspect via /api/mcp
        </BusyLabel>
      </button>
      <p role="status">
        <span key={busy ? 'pending' : 'complete'}>
          {busy ? 'Requesting published evidence…' : result?.summary}
        </span>
      </p>
      {result && (
        <div className="mcp-result" aria-busy={busy}>
          {result.evidence && (
            <div className="mcp-claims">
              <p>{result.evidence.provenance}</p>
              {result.evidence.claims.map((claim) => (
                <section key={claim.id}>
                  <h4>{claim.title}</h4>
                  <p>{claim.claim}</p>
                  {claim.caveats.map((caveat) => (
                    <p className="artifact-note" key={caveat}>
                      {caveat}
                    </p>
                  ))}
                  <ul>
                    {claim.sources.map((source) => (
                      <li key={source.id}>
                        {source.url ? (
                          <a className="text-link" href={source.url}>
                            {source.label}
                          </a>
                        ) : (
                          source.label
                        )}
                        {' · '}
                        {PROVENANCE_LABELS[source.provenance]}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
          {result.json && (
            <details>
              <summary>
                <ChevronRight aria-hidden="true" />
                Raw JSON
              </summary>
              <pre tabIndex={0}>
                <code>{result.json}</code>
              </pre>
            </details>
          )}
        </div>
      )}
    </>
  );
}

export function PortfolioMcpDemo() {
  const [projectId, setProjectId] = useState('portfolio');
  return (
    <div className="mat">
      <div className="artifact-sheet mcp-demo">
        <h3>MCP evidence inspector</h3>
        <p>
          Run a live, read-only <code>get_project</code> request against this
          site’s published evidence.
        </p>
        <div className="mcp-controls">
          <select
            aria-label="Evidence project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            {projects.map((project) => (
              <option key={project.id} value={project.evidenceId}>
                {project.title}
              </option>
            ))}
          </select>
          <EvidenceRequest key={projectId} projectId={projectId} />
        </div>
        <Link className="text-link" to="/" hash="role-fit">
          Compare a job description in Role fit{' '}
          <span className="link-arrow" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </div>
  );
}
