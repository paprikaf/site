import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { CopyAction } from '@/components/CopyAction';
import { publicLinks } from '@/data/portfolio';
import type { Comparison } from './compare-role';
import { PROVENANCE_LABELS } from './evidence';
import type { ReportRow } from './report';
import { SAMPLE_ROLE_TEXT } from './sample-role';
import type { FitEvidence, FitEvidenceSource } from './types';

const DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

function formatGeneratedAt(value: string): string | null {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return DATE_FORMATTER.format(date);
}

function formatEvidenceReviewedAt(version: string): string | null {
  const datePart = version.match(/^(\d{4}-\d{2}-\d{2})\./)?.[1];
  return datePart ? formatGeneratedAt(`${datePart}T12:00:00Z`) : null;
}

function SourceReference({ source }: { source: FitEvidenceSource }) {
  const content = (
    <>
      <span className="role-fit__source-label">
        {source.label}
        {source.url && <ArrowUpRight aria-hidden="true" />}
      </span>
      <span className="role-fit__provenance">
        {PROVENANCE_LABELS[source.provenance]}
      </span>
    </>
  );

  if (!source.url) {
    return <span className="role-fit__source">{content}</span>;
  }

  return (
    <a
      className="role-fit__source"
      href={source.url}
      target="_blank"
      rel="noreferrer"
    >
      {content}
    </a>
  );
}

function EvidenceRecord({ evidence }: { evidence: FitEvidence }) {
  return (
    <div className="role-fit__evidence-record">
      <div className="role-fit__evidence-heading">
        <strong>{evidence.title}</strong>
        <span>{evidence.organization}</span>
      </div>
      <p>{evidence.claim}</p>

      <div
        className="role-fit__sources"
        role="group"
        aria-label="Evidence sources"
      >
        {evidence.sources.map((source) => (
          <SourceReference
            key={`${evidence.id}-${source.id}`}
            source={source}
          />
        ))}
      </div>

      {evidence.caveats.length > 0 ? (
        <ul className="role-fit__caveats" aria-label="Evidence context">
          {evidence.caveats.map((caveat) => (
            <li key={caveat}>{caveat}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

const filters = [
  ['all', 'All'],
  ['direct', 'Direct'],
  ['adjacent', 'Related'],
  ['unknown', 'To ask'],
] as const;
const labels = {
  direct: 'Direct match',
  adjacent: 'Related work',
  unknown: 'Ask Ahmed',
};
const reportLabels = {
  sample: 'Sample comparison',
  ai: 'AI-assisted comparison',
  local: 'Local comparison',
};

function Requirement({ row }: { row: ReportRow }) {
  const heading = (
    <>
      <span className="role-fit__relation">
        {labels[row.relationship]}
        {row.priority !== 'inferred' && (
          <small>
            {row.priority === 'preferred' ? 'Preferred' : 'Required'}
          </small>
        )}
      </span>
      <span className="role-fit__excerpt">
        {row.excerpt}
        <span className="role-fit__reference">
          {row.evidence.length
            ? [...new Set(row.evidence.map((item) => item.title))].join(' · ')
            : row.detail}
        </span>
      </span>
    </>
  );

  if (!row.evidence.length)
    return <div className="role-fit__row">{heading}</div>;
  return (
    <details className="role-fit__match">
      <summary className="role-fit__row">
        {heading}
        <ChevronRight aria-hidden="true" />
      </summary>
      <div className="role-fit__proof">
        <p>{row.detail}</p>
        {row.evidence.map((item) => (
          <EvidenceRecord key={item.id} evidence={item} />
        ))}
      </div>
    </details>
  );
}

export function FitReport({
  comparison: { report, retryAt },
  onEdit,
  onReset,
  hasDraft,
}: {
  comparison: Comparison;
  onEdit: () => void;
  onReset: () => void;
  hasDraft: boolean;
}) {
  const [filter, setFilter] = useState<'all' | ReportRow['relationship']>(
    'all'
  );
  const { rows, kind, questions } = report;
  const visible =
    filter === 'all' ? rows : rows.filter((row) => row.relationship === filter);
  const reviewed = formatEvidenceReviewedAt(report.evidenceVersion);
  const canFilter = new Set(rows.map((row) => row.relationship)).size > 1;

  return (
    <article className="role-fit__desk" aria-labelledby="fit-brief-title">
      <div className="role-fit__result-actions">
        <span className="role-fit__desk-label">{reportLabels[kind]}</span>
        {kind === 'sample' ? (
          <button type="button" className="role-fit__button" onClick={onEdit}>
            {hasDraft ? 'Back to your role' : 'Compare your role'}
          </button>
        ) : (
          <>
            <button type="button" className="role-fit__button" onClick={onEdit}>
              Edit role
            </button>
            <button
              type="button"
              className="role-fit__button"
              onClick={onReset}
            >
              New role
            </button>
          </>
        )}
      </div>
      <header className="role-fit__desk-header">
        <h3 id="fit-brief-title">{report.title}</h3>
        {kind === 'sample' && (
          <details className="role-fit__posting">
            <summary>
              <ChevronRight aria-hidden="true" />
              Read the sample posting
            </summary>
            <p>{SAMPLE_ROLE_TEXT}</p>
          </details>
        )}
        {kind === 'local' && (
          <p className="role-fit__summary">
            {retryAt
              ? `AI request limit reached. Try again around ${new Date(retryAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`
              : 'The live comparison was unavailable.'}{' '}
            Your browser checked the posting for terms in Ahmed’s published
            work.
          </p>
        )}
        {kind === 'ai' && (
          <p className="role-fit__summary">
            Open a requirement to check its sources. Where the evidence is
            incomplete, ask Ahmed directly.
          </p>
        )}
      </header>
      <section className="role-fit__breakdown" aria-label="Role requirements">
        {canFilter ? (
          <div
            className="role-fit__filters"
            role="group"
            aria-label="Filter requirements"
          >
            {filters.map(([value, label]) => {
              const count =
                value === 'all'
                  ? rows.length
                  : rows.filter((row) => row.relationship === value).length;
              if (!count) return null;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label} <span>{count}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <h4 className="role-fit__count">
            {rows.length} {rows.length === 1 ? 'requirement' : 'requirements'}
          </h4>
        )}
        <p className="sr-only" role="status">
          Showing {visible.length} of {rows.length} requirements.
        </p>
        <ul className="role-fit__requirements">
          {visible.map((row) => (
            <li key={row.excerpt}>
              <Requirement row={row} />
            </li>
          ))}
        </ul>
      </section>
      <section
        className="role-fit__desk-section"
        aria-labelledby="fit-questions-title"
      >
        <div className="role-fit__question-head">
          <h4 id="fit-questions-title">Questions to ask Ahmed</h4>
          <CopyAction
            label="Copy questions"
            className="role-fit__button"
            text={questions.map((q, i) => `${i + 1}. ${q}`).join('\n\n')}
          />
        </div>
        <ol className="role-fit__questions">
          {questions.map((question, index) => (
            <li key={index}>{question}</li>
          ))}
        </ol>
      </section>
      <footer className="role-fit__disclosure">
        <p>
          {reviewed ? `Sources reviewed ${reviewed}. ` : ''}Ask Ahmed about
          experience outside these sources.{' '}
          <a href="#ask-your-ai">Explore the sources with your AI</a>.
        </p>
        <div className="role-fit__brief-links">
          <a href={publicLinks.calendar}>
            Book a call <ArrowUpRight aria-hidden="true" />
          </a>
          <a href={publicLinks.email}>Email Ahmed</a>
          <Link to="/resume">
            View résumé <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </article>
  );
}
