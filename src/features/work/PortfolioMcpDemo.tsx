import { ChevronRight } from 'lucide-react';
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
        className="mcp-run"
        type="button"
        aria-disabled={busy}
        onClick={() => void run()}
      >
        {busy ? 'Inspecting…' : 'Inspect via /api/mcp'}
      </button>
      <p role="status">
        {busy ? 'Requesting published evidence…' : result?.summary}
      </p>
      {result?.evidence && (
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
      {result?.json && (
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
          Compare a job description in Role fit →
        </Link>
      </div>
    </div>
  );
}
