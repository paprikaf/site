import { ArrowUpRight } from 'lucide-react';
import type { Project } from '@/data/portfolio';
import { Architecture, Inspector } from './Inspector';
import { PortfolioMcpDemo } from './PortfolioMcpDemo';

const operations = [
  {
    label: 'Models & schemas',
    title: 'Model schemas & site structure',
    prompt:
      'List available models, fetch field types, validation rules, and relationships, inspect page hierarchy, and create or update data, page, section, component, or symbol models.',
    steps: [
      [
        'Discovery',
        'List Builder models, get full model schemas (field types, validation, relationships), and inspect the page hierarchy tree.',
      ],
      [
        'Schema edits',
        'Create new models or add fields and validation rules to existing models without breaking published content.',
      ],
    ] as [string, string][],
    example:
      'Show me the schema for the "product" model, then add a required dimensions field.',
  },
  {
    label: 'Content & variations',
    title: 'Content CRUD, duplication & A/B variations',
    prompt:
      'Query entries with targeted field filters, run fast two-step ID search across large spaces, create or duplicate draft variations, and update targeting or scheduling rules.',
    steps: [
      [
        'Query & search',
        'Filter entries by model and field criteria, search published and draft content, or pull IDs first on large datasets before loading full trees.',
      ],
      [
        'Create & target',
        'Create or duplicate draft page and A/B test variations with auto-generated URLs, update custom-attribute targeting and schedules, and return direct Builder editor links.',
      ],
    ] as [string, string][],
    example:
      'Create a draft variation of the Summer Sale page keeping the same block structure, update the hero copy, and target powerUser = true.',
  },
  {
    label: 'Assets & components',
    title: 'Assets, custom components & design metadata',
    prompt:
      'Search the space asset library and read registered custom components, design tokens, and templates so generated layouts stay anchored to the real design system.',
    steps: [
      [
        'Asset search',
        'Search images, videos, and documents by filename patterns, asset types, and metadata with inline visual previews.',
      ],
      [
        'Design system',
        'Fetch registered custom components, space design tokens (colors, spacing, typography), and templates so generated content references real components instead of guessing.',
      ],
    ] as [string, string][],
    example:
      'Find hero product images, check registered custom components and design tokens, and draft a landing section from an existing template.',
  },
  {
    label: 'Symbols',
    title: 'Reusable Symbols & composition',
    prompt:
      'Promote block structures like headers or promo banners into reusable Symbols synced across multiple pages.',
    steps: [
      [
        'Reuse',
        'Turn recurring block structures into auto-published Symbols on the symbol model so updates propagate across every page referencing them.',
      ],
      [
        'Integrity',
        'Validate block payloads against model schemas and registered component definitions before writing back to the Space.',
      ],
    ] as [string, string][],
    example:
      'Turn this Summer promo banner into a reusable Symbol called "Promo Banner."',
  },
  {
    label: 'HTTP & OAuth',
    title: 'Streamable HTTP & OAuth 2.0 DCR',
    prompt:
      'Connect MCP clients over Streamable HTTP using standard OAuth 2.0 with dynamic client registration and Space-scoped user verification.',
    steps: [
      [
        'Auth & Space',
        'OAuth 2.0 with dynamic client registration lets clients sign in through Builder, pick the target Space, and verify active session context before writing.',
      ],
      [
        'Transport',
        'Served over Streamable HTTP at https://mcp.builder.io/mcp/publish for Claude, Cursor, GitHub Copilot, and custom MCP clients.',
      ],
    ] as [string, string][],
    example: `{
  "mcpServers": {
    "builder-cms": {
      "url": "https://mcp.builder.io/mcp/publish",
      "transport": "http"
    }
  }
}`,
    isCode: true,
  },
];

function BuilderOperations() {
  return (
    <Inspector
      label="Builder CMS MCP capabilities"
      tabs={operations.map(
        ({ label, title, prompt, steps, example, isCode }) => ({
          label,
          content: (
            <div className="mat">
              <div className="artifact-sheet">
                <h3>{title}</h3>
                <p>{prompt}</p>
                <dl className="artifact-steps">
                  {steps.map(([name, description]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{description}</dd>
                    </div>
                  ))}
                </dl>
                {isCode ? (
                  <pre tabIndex={0}>
                    <code>{example}</code>
                  </pre>
                ) : (
                  <p className="artifact-note">
                    Documented prompt · “{example}”
                  </p>
                )}
                <p className="artifact-note">
                  Documented surface on builder.io/c/docs/mcp-builder-server. I
                  built and launched v1; the Builder.io engineering team owns
                  and continues expanding the server today.
                </p>
              </div>
            </div>
          ),
        })
      )}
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
