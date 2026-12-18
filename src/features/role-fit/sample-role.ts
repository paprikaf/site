import type { Report } from './report';
import type { FitEvidence } from './types';

export const SAMPLE_ROLE_LABEL = 'Software Engineer, AI Tooling & Integrations';

const api =
  'Ship TypeScript APIs and a React interface for configuring and testing integrations.';
const agents =
  'Build tools for AI agents, with clear contracts, useful errors, and evaluation cases grounded in real user tasks.';
const recovery =
  'Trace failed requests across third-party APIs and make retries and recovery predictable.';
const ownership =
  'Experience shipping a developer-facing tool and maintaining it after launch.';
const feedback =
  'A track record of turning feedback from non-engineers into a simpler workflow.';
const operations =
  'Experience operating an on-call rotation for a high-volume integration service is a plus.';

export const SAMPLE_ROLE_TEXT = `${SAMPLE_ROLE_LABEL}

Build tools that let product teams connect their existing software to AI assistants. You’ll own integrations from the first conversation with a user through release and support.

What you’ll do
- ${api}
- ${agents}
- ${recovery}

What you’ll bring
- ${ownership}
- ${feedback}

${operations}`;

export function sampleReport(
  claim: (id: string) => FitEvidence,
  evidenceVersion: string
): Report {
  return {
    kind: 'sample',
    title: SAMPLE_ROLE_LABEL,
    evidenceVersion,
    rows: [
      {
        excerpt: ownership,
        priority: 'required',
        relationship: 'direct',
        detail:
          'The Discogs SDK gives you a public package and a repository where you can check ongoing maintenance.',
        evidence: [claim('discogs-sdk-authorship')],
      },
      {
        excerpt: feedback,
        priority: 'required',
        relationship: 'direct',
        detail:
          'When sales reps skipped a standalone app, Ahmed moved the workflow into the tools they already used.',
        evidence: [claim('builder-inbound-triage-agent')],
      },
      {
        excerpt: api,
        priority: 'required',
        relationship: 'adjacent',
        detail:
          'The SDK covers TypeScript API design and Builder Academy covers React. An integration testing UI is still an open question.',
        evidence: [
          claim('discogs-sdk-capabilities'),
          claim('builder-academy-application-engineering'),
        ],
      },
      {
        excerpt: agents,
        priority: 'required',
        relationship: 'adjacent',
        detail:
          'The CMS server exposes tools to AI clients. The inbound agent shows evaluation against real decisions. Ask how tool errors reached users.',
        evidence: [
          claim('builder-mcp-initial-production'),
          claim('builder-inbound-hubspot-sequences'),
        ],
      },
      {
        excerpt: recovery,
        priority: 'required',
        relationship: 'adjacent',
        detail:
          'Ahmed describes planning for failure and recovery. Ask for a specific incident involving retries across APIs.',
        evidence: [claim('portfolio-production-systems-practice')],
      },
      {
        excerpt: operations,
        priority: 'preferred',
        relationship: 'unknown',
        detail:
          'The public record leaves both on-call responsibility and traffic volume open.',
        evidence: [],
      },
    ],
    questions: [
      'Which change to the Discogs SDK was hardest to release without breaking existing clients?',
      'Can you walk through one lead the agent misclassified and what you changed after a rep corrected it?',
      'Have you been on call for an integration service? How would you recover from a timeout without repeating a write?',
    ],
  };
}
