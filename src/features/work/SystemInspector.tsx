import { ArrowUpRight } from 'lucide-react';
import type { Project } from '@/data/portfolio';
import { Architecture, Inspector } from './Inspector';
import { PortfolioMcpDemo } from './PortfolioMcpDemo';

const operations = [
  {
    label: 'Inspect models',
    name: 'list_builder_models',
    prompt:
      'List the models in this space, then show the fields and validation rules for the product model.',
  },
  {
    label: 'Create entry',
    name: 'create_builder_content',
    prompt:
      'Create a draft product entry using the required fields in the model. Leave it unpublished for review.',
  },
  {
    label: 'Update entry',
    name: 'update_content',
    prompt:
      'Change the headline in the existing draft and keep its current targeting and publication status.',
  },
];

function BuilderOperations() {
  return (
    <Inspector
      label="Builder CMS operations"
      tabs={operations.map(({ label, name, prompt }) => ({
        label,
        content: (
          <div className="mat">
            <div className="artifact-sheet">
              <h3>Documented MCP operation</h3>
              <p>{prompt}</p>
              <pre tabIndex={0}>
                <code>
                  {JSON.stringify(
                    { method: 'tools/call', params: { name } },
                    null,
                    2
                  )}
                </code>
              </pre>
              <p className="artifact-note">
                Request excerpt · Arguments omitted. No request is sent to
                Builder.
              </p>
              <p>
                I launched v1. The Builder.io engineering team now owns the
                server.
              </p>
            </div>
          </div>
        ),
      }))}
    />
  );
}

const workflows = [
  {
    label: 'Territory planning',
    input:
      'A prompt, an ideal customer profile or a saved template starts quarterly planning or onboarding.',
    routing:
      'Research models combine HubSpot records and product activity with external company and contact data.',
    review:
      'Reps review enriched accounts and contacts matching their target personas.',
  },
  {
    label: 'Outbound signals',
    input:
      'A first product login at an assigned target account triggers contact enrichment.',
    routing:
      'The platform combines usage signals with research on champions, power users and executives to prioritize accounts.',
    review:
      'Reps review signals on their dashboard and decide whether to start an email or sequence.',
  },
  {
    label: 'Inbound triage',
    input:
      'An incoming lead enters the Slack queue with company and contact enrichment.',
    routing:
      'The agent proposes a path — qualify, recycle, nurture, bot or partner — and drafts a reply.',
    review:
      'Reps corrected decisions and wording in Slack. I evaluated those corrections before turning on HubSpot follow-up sequences.',
  },
];

function GtmWorkflow() {
  return (
    <Inspector
      label="GTM workflows"
      tabs={workflows.map(({ label, input, routing, review }) => ({
        label,
        content: (
          <Architecture
            title="Workflow architecture"
            steps={[
              ['Input signals', input],
              ['Multi-model routing', routing],
              ['Rep review', review],
            ]}
            note="I choose models by task, latency and evaluation results. This account describes internal work at Builder.io."
          />
        ),
      }))}
    />
  );
}

// Verbatim TypeScript excerpts from core/README.md, @cr8.audio/discogs-sdk v3.0.0.
const excerpts = [
  {
    label: 'Workers root (.)',
    note: 'The root uses web APIs and has zero runtime dependencies. The application receives the callback.',
    code: `import { DiscogsSDK } from '@cr8.audio/discogs-sdk';

const sdk = new DiscogsSDK({
  DiscogsConsumerKey: 'your_consumer_key',
  DiscogsConsumerSecret: 'your_consumer_secret',
  callbackUrl: 'https://your-app.example/api/auth/discogs/callback',
  userAgent: 'YourApp/1.0 +https://your-app.example',
});

// 1. Send the user to Discogs to authorize.
const { verificationURL } = await sdk.auth.getRequestToken();`,
  },
  {
    label: 'Node OAuth (./node)',
    note: 'Only the Node entry point imports the local callback server. The CLI supplies the consumer key and secret.',
    code: `import { DiscogsSDK } from '@cr8.audio/discogs-sdk';
import { NodeAuth } from '@cr8.audio/discogs-sdk/node';

const sdk = new DiscogsSDK({ DiscogsConsumerKey, DiscogsConsumerSecret });
const auth = new NodeAuth(sdk.auth.base);

await auth.authenticate(); // prints a URL, waits on http://localhost:4567/callback
const identity = await auth.getUserIdentity();`,
  },
  {
    label: 'Rate-limit & CI gate',
    note: 'The client reads X-Discogs-Ratelimit* headers and honors Retry-After. CI runs pnpm run check:bundle to keep Node built-ins out of the root and ./utils.',
    code: `import { isRateLimitError } from '@cr8.audio/discogs-sdk';

try {
  await sdk.search.getSearchResults({ query: 'rush' });
} catch (error) {
  if (isRateLimitError(error)) {
    console.log('retry after', error.rateLimit.retryAfterSeconds, 'seconds');
  }
}`,
  },
];

function SdkComparison() {
  return (
    <Inspector
      label="Discogs SDK v3.0.0 examples"
      tabs={excerpts.map(({ label, note, code }) => ({
        label,
        content: (
          <div className="mat">
            <div className="artifact-sheet">
              <h3>TypeScript · v3.0.0</h3>
              <pre tabIndex={0}>
                <code>{code}</code>
              </pre>
              <p>{note}</p>
              <a
                className="text-link"
                href="https://github.com/Cr8-audio/discogs-sdk/blob/main/core/README.md"
              >
                Discogs SDK README
              </a>
            </div>
          </div>
        ),
      }))}
    />
  );
}

const contributions = [
  [
    59,
    'OAuth URL detection',
    'Detect OAuth sign-in links printed in terminal output so people can open them directly.',
  ],
  [
    2647,
    'Approval flow',
    'Show people the proposed action and give them controls to review it.',
  ],
  [2823, 'Meeting capture', 'Add the interface for capturing meetings.'],
  [
    2887,
    'Meeting history',
    'Make previously captured meetings browsable in a history view.',
  ],
  [
    4409,
    'Organization roles and member search',
    'Add frontend role controls and member search. Backend authorization was outside this contribution.',
  ],
  [
    4506,
    'Nomad documentation',
    'Document how to install Nomad as a community template.',
  ],
] as const;

function Contributions() {
  return (
    <Inspector
      label="Merged Agent Native pull requests"
      tabs={contributions.map(([number, title, scope]) => ({
        label: '#' + number,
        content: (
          <div className="mat">
            <div className="artifact-sheet">
              <p className="artifact-note">
                Merged contribution · BuilderIO/agent-native
              </p>
              <h3>{title}</h3>
              <p>{scope}</p>
              <a
                className="text-link"
                href={`https://github.com/BuilderIO/agent-native/pull/${number}`}
              >
                Pull request #{number} <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          </div>
        ),
      }))}
    />
  );
}

export function SystemInspector({
  project,
}: {
  project: Extract<Project, { kind: 'system' }>;
}) {
  switch (project.id) {
    case 'mcp':
      return <BuilderOperations />;
    case 'operational-ai':
      return <GtmWorkflow />;
    case 'discogs-sdk':
      return <SdkComparison />;
    case 'agent-native':
      return <Contributions />;
    case 'portfolio':
      return <PortfolioMcpDemo />;
  }
}
