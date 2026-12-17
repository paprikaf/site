export type TechIconId = (typeof technology)[keyof typeof technology]['icon'];

export type TechItem = {
  name: string;
  icon: TechIconId;
  note: string;
  color: string;
};

const technology = {
  MCP: { icon: 'mcp', color: '#4a4860' },
  TypeScript: { icon: 'typescript', color: '#3178c6' },
  'Node.js': { icon: 'node', color: '#43853d' },
  'Builder API': { icon: 'builder', color: '#dc6729' },
  'Multi-model LLMs': { icon: 'routing', color: '#826095' },
  HubSpot: { icon: 'hubspot', color: '#ef6839' },
  Slack: { icon: 'slack', color: '#611f69' },
  Exa: { icon: 'exa', color: '#3861bc' },
  Clay: { icon: 'clay', color: '#438278' },
  Apollo: { icon: 'apollo', color: '#ac8415' },
  React: { icon: 'react', color: '#087ea4' },
  'Builder.io': { icon: 'builder', color: '#dc6729' },
  OAuth: { icon: 'oauth', color: '#75629a' },
  'TanStack Start': { icon: 'tanstack', color: '#b97023' },
  'Three.js': { icon: 'threejs', color: '#565963' },
  'Cloudflare Workers': { icon: 'workers', color: '#e57829' },
  Convex: { icon: 'convex', color: '#d95837' },
  Discogs: { icon: 'discogs', color: '#535653' },
  'OAuth 1.0a': { icon: 'oauth', color: '#75629a' },
  'Agent Native': { icon: 'agent-native', color: '#725a91' },
  Drizzle: { icon: 'drizzle', color: '#678528' },
  Tauri: { icon: 'tauri', color: '#159aaa' },
  Rust: { icon: 'rust', color: '#aa6244' },
  'Next.js': { icon: 'nextjs', color: '#555962' },
  'Payload CMS': { icon: 'payload', color: '#35383d' },
  PostgreSQL: { icon: 'postgresql', color: '#416783' },
  Docker: { icon: 'docker', color: '#1d78c5' },
  Cloudflare: { icon: 'cloudflare', color: '#db7929' },
  'Ubuntu Linux': { icon: 'ubuntu', color: '#dd542b' },
  'TanStack Router': { icon: 'tanstack', color: '#b97023' },
  'AI SDK': { icon: 'ai-sdk', color: '#675b81' },
  WebGPU: { icon: 'webgpu', color: '#8467a6' },
  Vercel: { icon: 'vercel', color: '#565962' },
} as const;

function tech(name: keyof typeof technology, note: string): TechItem {
  return { name, note, ...technology[name] };
}

export type PortfolioLink = {
  label: string;
  href: string;
};

export type ProductId =
  | '3p'
  | 'crate'
  | 'academy'
  | 'numedia'
  | 'galite'
  | 'nomad';
export type SystemId =
  | 'mcp'
  | 'operational-ai'
  | 'discogs-sdk'
  | 'agent-native'
  | 'portfolio';
export type ProjectId = ProductId | SystemId;

export type Project = {
  evidenceId: ProjectId;
  ownership: string;
  organization: string;
  year: string;
  title: string;
  shortTitle: string;
  summary: string;
  story: [lead: string, body: string];
  highlights: [string, string, string];
  stack: TechItem[];
  links: PortfolioLink[];
  featured?: boolean;
  relatedProjectId?: ProjectId;
} & (
  | { kind: 'product'; id: ProductId; image: { src: string; alt: string } }
  | { kind: 'system'; id: SystemId; image?: never }
);

export type Experience = {
  company: string;
  roles: { title: string; period: string }[];
  summary: string;
};

export const projects: Project[] = [
  {
    id: '3p',
    evidenceId: '3p',
    kind: 'product',
    title: '3P Packaging Platform',
    shortTitle: '3P Packaging',
    year: '2026',
    ownership: 'Built',
    organization: 'Technical advisory',
    featured: true,
    image: {
      src: '/work/3p.webp',
      alt: 'The 3P configurator shows a black Dorka PET bottle and its FT21/29 cap in an exploded view.',
    },
    summary:
      'Bilingual 3D PET bottle configurator on Cloudflare Workers paired with a separate Convex factory app for maintenance and production.',
    story: [
      'Olive-oil buyers needed to check bottle shapes and cap fit in French or English, while the factory needed to track maintenance and production runs.',
      'I built both systems in one repository. The public TanStack Start site loads Three.js on demand. A separate Cloudflare Worker serves the private Convex factory application. I delivered both as a fixed-scope advisory project.',
    ],
    highlights: [
      'A build step moves inline hydration scripts into content-hashed files so the public site can enforce a strict Content Security Policy.',
      'Zod checks every bottle and cap measurement before the build. Unverified dimensions in public copy fail CI.',
      'The plant app tracks machines, moulds, spare parts, and maintenance. Each mould run keeps a snapshot of its material recipe.',
    ],
    stack: [
      tech(
        'TanStack Start',
        'Prerenders all FR/EN routes to static HTML and serves the separate factory SPA.'
      ),
      tech(
        'React',
        'Drives the catalog, bilingual UI, and configurator controls.'
      ),
      tech(
        'TypeScript',
        'Enforces build-time Zod Spec<T> validation across bottle dimensions and claims.'
      ),
      tech(
        'Three.js',
        'Lazy-loads procedural 3D studio and exploded cap/bottle views with a 2D SVG fallback.'
      ),
      tech(
        'Cloudflare Workers',
        'Serves static assets with strict CSP headers and rate-limits /api/inquiry submissions.'
      ),
      tech(
        'Convex',
        'Persists recursive plant asset trees, mould-run recipes, and maintenance records behind Convex Auth.'
      ),
    ],
    links: [{ label: '3p-packaging.tn', href: 'https://3p-packaging.tn' }],
  },
  {
    id: 'galite',
    evidenceId: 'galite',
    kind: 'product',
    title: 'Galite',
    shortTitle: 'Galite',
    year: '2026–Now',
    ownership: 'Building (alpha)',
    organization: 'Independent',
    image: {
      src: '/work/galite.webp',
      alt: 'The Galite desktop app site shows how notes and AI sessions connect to a work profile.',
    },
    summary:
      'Early-alpha macOS desktop and web app that turns local notes and AI sessions into an evidence-backed career profile exposed via OAuth-scoped MCP.',
    story: [
      'I’m building Galite so people can share evidence of their work with AI assistants while keeping control of their local files.',
      'The early-alpha macOS app imports selected notes and AI session logs into a career profile. People review the facts they want to share, then authorize clients to query that context through an OAuth-protected MCP server.',
    ],
    highlights: [
      'Rust uses cap-std directory handles, rejects symlinks and sensitive paths, and limits reads to 16 MiB per file and 64 MiB per inventory.',
      'The desktop client validates OAuth state and PKCE on a temporary loopback listener. If Keychain is unavailable, credential storage stops.',
      'Convex builds a stateless MCP server for each request and registers only the tools permitted by the caller’s scopes.',
    ],
    stack: [
      tech(
        'Tauri',
        'Packages the native macOS shell with strict per-command IPC capability manifests.'
      ),
      tech(
        'Rust',
        'Enforces cap-std directory handles, loopback OAuth PKCE callbacks, and OS Keychain storage.'
      ),
      tech(
        'React',
        'Renders onboarding, explicit fact review, and source intake flows.'
      ),
      tech(
        'TypeScript',
        'Shares intake schemas, Convex functions, and MCP tool contracts across web and desktop.'
      ),
      tech(
        'Convex',
        'Stores private originals, runs durable agent workflows, and hosts the HTTP MCP boundary.'
      ),
      tech(
        'OAuth',
        'Binds Better Auth OAuth 2.1 tokens and RFC 9728 resource metadata to scoped MCP access.'
      ),
      tech(
        'MCP',
        'Exposes owner-approved career context to authorized AI clients per principal scope.'
      ),
    ],
    links: [{ label: 'galite.ai', href: 'https://galite.ai/' }],
  },
  {
    id: 'nomad',
    evidenceId: 'nomad',
    kind: 'product',
    title: 'Nomad',
    shortTitle: 'Nomad',
    year: '2026–Now',
    ownership: 'Building',
    organization: 'Open source',
    image: {
      src: '/work/nomad.webp',
      alt: 'Nomad’s presence dashboard maps stays and shows visa-day counts and upcoming limits.',
    },
    summary:
      'Open-source travel-presence and tax-day tracker built on Agent Native, combining a deterministic compliance engine with a multi-model agent on the same ledger.',
    story: [
      'Trips across time zones make it easy to miscount days in a rolling travel window.',
      'I’m building Nomad on Agent Native. A deterministic engine counts calendar days, while the map and a multi-model agent share one Drizzle-backed record of stays. The estimates are informational only. Consult a qualified professional for legal or tax advice.',
    ],
    highlights: [
      'The engine uses inclusive dates and saved time zones to check Schengen 90/180 windows, calendar-year thresholds, and visa expiry.',
      'Per-owner lock rows serialize updates so concurrent edits cannot create duplicate confirmed open stays.',
      'Signed requests delegate read-only travel searches to Agent Native Mail. Imported stays await confirmation, and Nomad never holds Gmail credentials.',
    ],
    stack: [
      tech(
        'Agent Native',
        'Shares one typed action surface between the React cockpit, CLI scripts, and embedded agent.'
      ),
      tech(
        'TypeScript',
        'Implements the pure calendar-date compliance engine (d3-geo map + Zod-validated actions).'
      ),
      tech(
        'AI SDK',
        'Supports multi-provider model routing across Anthropic, OpenAI, Google, Groq, Mistral, Cohere, OpenRouter, and Ollama.'
      ),
      tech(
        'Drizzle',
        'Persists stays, visas, rules, and serialized owner locks across PostgreSQL and libSQL.'
      ),
    ],
    links: [
      { label: 'Nomad source', href: 'https://github.com/paprikaf/nomad' },
      {
        label: 'Agent Native listing',
        href: 'https://www.agent-native.com/apps/community/nomad/',
      },
    ],
  },
  {
    id: 'agent-native',
    evidenceId: 'agent-native',
    kind: 'system',
    title: 'Agent Native',
    shortTitle: 'Agent Native',
    year: '2026',
    ownership: 'Contributor',
    organization: 'Open source',
    summary:
      'Six merged open-source PRs to Builder’s Agent Native framework covering approval UI, meeting capture and history, OAuth terminal detection, org role controls, and docs.',
    story: [
      'I contributed six merged pull requests to Builder’s open-source Agent Native framework.',
      'While building Nomad, I worked on approval flows, meeting tools, and sign-in links. I also contributed organization role UI and template documentation. My role on the framework is contributor. The core team owns maintenance and authorization.',
    ],
    highlights: [
      'PRs #59 and #2647 cover terminal OAuth link detection and human approval screens.',
      'PRs #2823 and #2887 cover meeting capture and browsable meeting history.',
      'PR #4409 covers role controls and member search in the UI. PR #4506 documents installing Nomad as a community template.',
    ],
    stack: [
      tech(
        'TypeScript',
        'Types approval states, meeting records, and organization role UI components.'
      ),
      tech(
        'React',
        'Renders approval prompts, meeting capture/history views, and member search controls.'
      ),
      tech(
        'OAuth',
        'Detects sign-in URLs emitted in terminal output so users can complete auth directly.'
      ),
    ],
    links: [
      {
        label: 'Merged PRs',
        href: 'https://github.com/BuilderIO/agent-native/pulls?q=is%3Apr+is%3Amerged+author%3Apaprikaf',
      },
    ],
  },
  {
    id: 'operational-ai',
    evidenceId: 'operational-ai',
    kind: 'system',
    title: 'Internal AI GTM Platform',
    shortTitle: 'AI GTM Platform',
    year: '2025–Now',
    ownership: 'Current work',
    organization: 'Builder.io',
    summary:
      'Multi-model internal platform for Builder.io’s sales and marketing teams covering account research, territory planning, and Slack-reviewed inbound triage.',
    story: [
      'Sales reps had to piece together CRM records, product usage, and external research before they could decide who to contact.',
      'I built Builder.io’s internal AI GTM platform to bring those signals into territory planning, account dashboards, and inbound triage. Reps reviewed the agent’s decisions and draft replies in Slack. Their corrections shaped the qualification rules and wording before I automated follow-ups in HubSpot. This is my account of internal work.',
    ],
    highlights: [
      'The triage agent distinguishes qualified leads, recycling, nurturing, bots, and partnership inquiries.',
      'Research, synthesis, and classification use different models based on complexity, latency budgets, and evaluation results.',
      'Teams generate territories from prompts, customer profiles, or templates. A target account’s first login triggers a contact lookup.',
    ],
    stack: [
      tech(
        'Multi-model LLMs',
        'Routes research, enrichment, and triage steps by task complexity, latency, and eval accuracy.'
      ),
      tech(
        'TypeScript',
        'Orchestrates signal pipelines, enrichment adapters, and CRM workflow contracts.'
      ),
      tech(
        'HubSpot',
        'Syncs account/contact state and runs gated follow-up sequences after triage.'
      ),
      tech(
        'Slack',
        'Hosts the human-in-the-loop review queue used to evaluate and tune inbound triage.'
      ),
      tech(
        'Exa',
        'Retrieves web research sources for account briefs alongside Parallel AI and Similarweb.'
      ),
      tech(
        'Clay',
        'Runs structured company and contact enrichment waterfalls.'
      ),
      tech(
        'Apollo',
        'Resolves target-persona contacts when accounts enter territory or signal workflows.'
      ),
    ],
    links: [{ label: 'Résumé entry', href: '/resume#operational-ai' }],
  },
  {
    id: 'portfolio',
    evidenceId: 'portfolio',
    kind: 'system',
    title: 'paprikaf.com',
    shortTitle: 'paprikaf.com',
    year: '2025–Now',
    ownership: 'Creator + maintainer',
    organization: 'Open source',
    summary:
      'Open-source Vite/React portfolio with a hand-rolled stateless MCP server, schema-constrained role comparison, and an SSRF-hardened job-posting importer.',
    story: [
      'I wanted people and their AI tools to see exactly which published claims support a role comparison.',
      'I built a stateless MCP server and a role-fit pipeline around approved-claims.json. The model selects approved claim IDs and quotes from the supplied role. The server validates those references and writes the visible brief. PDF and DOCX extraction stays in the browser.',
    ],
    highlights: [
      'One schema-constrained model call classifies requirements. The server rejects unknown or duplicate IDs, missing excerpts, and uncovered requirements.',
      'The HTTPS importer checks IPv4 and IPv6 destinations on each redirect and limits response size and time. DNS resolution still precedes the connection.',
      'The Streamable HTTP server exposes project lookups, role comparison, and ChatGPT search and fetch tools with origin checks and bounded request bodies.',
    ],
    stack: [
      tech(
        'React',
        'Renders the portfolio, /work index, résumé, and role-fit workbench.'
      ),
      tech(
        'TypeScript',
        'Enforces Zod schemas across approved claims, MCP JSON-RPC, and URL guard rules.'
      ),
      tech(
        'TanStack Router',
        'Handles client routing and URL-synced project selection and filters.'
      ),
      tech(
        'MCP',
        'Hand-rolled stateless Streamable HTTP server with Origin allowlist and ChatGPT search/fetch support.'
      ),
      tech(
        'AI SDK',
        'Runs schema-constrained classification (Output.object) and streams pipeline stage updates via SSE.'
      ),
      tech(
        'WebGPU',
        'Drives the stage-reactive vgpu WGSL wait field with automatic CSS and reduced-motion fallbacks.'
      ),
      tech(
        'Vercel',
        'Hosts the static Vite SPA, API Functions, and edge WAF rate limits on /api/fit.'
      ),
    ],
    links: [
      { label: 'Site source', href: 'https://github.com/paprikaf/site' },
      {
        label: 'MCP server docs',
        href: 'https://github.com/paprikaf/site/blob/main/docs/MCP_SERVER.md',
      },
      {
        label: 'Role-fit architecture',
        href: 'https://github.com/paprikaf/site/blob/main/ROLE_FIT_SYSTEM.md',
      },
    ],
  },
  {
    id: 'numedia',
    evidenceId: 'numedia',
    kind: 'product',
    title: 'Numedia E-commerce & Infrastructure',
    shortTitle: 'Numedia',
    year: '2025–26',
    ownership: 'Built',
    organization: 'Technical advisory',
    image: {
      src: '/work/numedia.webp',
      alt: 'Numedia’s French-language storefront displays computer accessories, appliances, and prices in Tunisian dinars.',
    },
    summary:
      'Migrated a Tunisian Next.js + Payload CMS storefront and PostgreSQL database onto containerized Ubuntu Linux behind Cloudflare with automated encrypted backups.',
    story: [
      'Numedia needed to move its French-language storefront to infrastructure the team could operate itself.',
      'In a separate advisory engagement, I migrated the Next.js and Payload CMS application and its PostgreSQL database to Ubuntu Linux. I containerized the runtime, set up HTTPS and media delivery through Cloudflare, and automated encrypted backups. Host and access details stay private.',
    ],
    highlights: [
      'The migration covered the Next.js 16 storefront, Payload CMS 3 admin and API, and PostgreSQL data.',
      'Docker packages the application for repeatable deployments. Cloudflare caches product imagery.',
      'Scheduled, encrypted database backups cover catalog and order data.',
    ],
    stack: [
      tech(
        'Next.js',
        'Serves the storefront frontend and embedded Payload CMS 3 routes.'
      ),
      tech(
        'Payload CMS',
        'Manages the e-commerce product catalog, media storage, and admin workflows.'
      ),
      tech(
        'PostgreSQL',
        'Stores the Payload CMS catalog, storefront records, and relational state.'
      ),
      tech(
        'Docker',
        'Containerizes the storefront runtime for repeatable deployments on Ubuntu.'
      ),
      tech(
        'Cloudflare',
        'Terminates HTTPS, protects the origin, and caches product imagery.'
      ),
      tech(
        'Ubuntu Linux',
        'Hosts the containerized storefront, PostgreSQL database, and encrypted backup jobs.'
      ),
    ],
    links: [],
  },
  {
    id: 'mcp',
    evidenceId: 'mcp',
    kind: 'system',
    title: 'Builder CMS MCP Server',
    shortTitle: 'Builder CMS MCP',
    year: '2025',
    ownership: 'Built v1',
    organization: 'Builder.io',
    featured: true,
    summary:
      'First production MCP server giving AI clients typed tools to query models and custom components, search assets, generate and duplicate entries or A/B variations, and manage targeting.',
    story: [
      'Teams were copying Builder schemas, component metadata, and JSON into AI assistants by hand.',
      'I built and launched the first production version of Builder’s CMS MCP server in TypeScript and Node.js over Streamable HTTP. It exposes Builder Space schemas, registered custom components, design metadata, digital assets, and content authoring operations — including creating, duplicating, targeting, and generating A/B variations — through typed Builder API contracts. A broader Builder.io engineering team owns and continues expanding the server today.',
    ],
    highlights: [
      'Exposes model schemas, page hierarchy, registered custom components, design tokens, and templates so AI clients generate layouts grounded in the Space’s real design system.',
      'Covers asset search, two-step ID-first content search for large spaces, entry creation and duplication, A/B and targeting variations, scheduling, and reusable Symbols.',
      'Took the server from initial design to production launch and public documentation before transitioning ongoing ownership and expansion to Builder’s core team.',
    ],
    stack: [
      tech(
        'MCP',
        'Exposes schemas, asset search, custom component metadata, content authoring, and variations over Streamable HTTP.'
      ),
      tech(
        'TypeScript',
        'Validates MCP tool input schemas and Builder API payload contracts.'
      ),
      tech(
        'Node.js',
        'Hosts the MCP server runtime bridging tool calls to Builder’s HTTP APIs.'
      ),
      tech(
        'OAuth',
        'Uses OAuth 2.0 with dynamic client registration for Space-scoped client sessions.'
      ),
      tech(
        'Builder API',
        'Reads model schemas, assets, custom components, and design tokens, and mutates content entries, variations, and Symbols.'
      ),
    ],
    links: [
      {
        label: 'Builder MCP docs',
        href: 'https://www.builder.io/c/docs/mcp-builder-server',
      },
    ],
  },
  {
    id: 'academy',
    evidenceId: 'academy',
    kind: 'product',
    title: 'Builder Academy',
    shortTitle: 'Builder Academy',
    year: '2024–25',
    ownership: 'Built',
    organization: 'Builder.io',
    image: {
      src: '/work/academy.webp',
      alt: 'Builder Academy’s course catalog, showing courses on frontend development and visual CMS workflows.',
    },
    summary:
      'Self-serve course platform built from zero on React, TypeScript, Convex, and Builder CMS so customers and partners learn asynchronously and meet on checkpoints.',
    story: [
      'Customer Engineers were repeating the same platform walkthroughs on live onboarding calls with every new customer and partner.',
      'I built Builder Academy from scratch on React, TypeScript, and Convex, using Builder.io as the CMS, so teams could learn asynchronously and meet with Customer Engineers on focused checkpoints instead — roughly cutting onboarding calls in half and giving the team bandwidth back for deeper work. Enablement and content teammates joined later, and a broader team maintains the platform today.',
    ],
    highlights: [
      'Shifted customer and partner onboarding from repetitive walkthrough calls to self-serve lessons with targeted checkpoint reviews, freeing up Customer Engineering bandwidth.',
      'Convex backs learner state and saved progress so customers and partners pick up courses where they left off, while Builder.io serves as the CMS for non-engineering curriculum updates.',
      'Documented the application and content models cleanly for the team that took over maintenance and expansion.',
    ],
    stack: [
      tech(
        'React',
        'Renders the course catalog, lesson views, and learner progress states.'
      ),
      tech(
        'TypeScript',
        'Models course structures, completion state, and platform integration contracts.'
      ),
      tech(
        'Convex',
        'Stores learner progress, course completion state, and backend application data.'
      ),
      tech(
        'Builder.io',
        'Serves as the CMS for enablement-authored curriculum content and visual pages.'
      ),
    ],
    links: [
      { label: 'academy.builder.io', href: 'https://academy.builder.io' },
    ],
  },
  {
    id: 'crate',
    evidenceId: 'crate',
    kind: 'product',
    title: 'Crate',
    shortTitle: 'Crate',
    year: '2024–Now',
    ownership: 'Building',
    organization: 'Independent',
    featured: true,
    relatedProjectId: 'discogs-sdk',
    image: {
      src: '/work/crate.webp',
      alt: 'Crate’s record room landing page, with a vinyl record and the option to connect a Discogs collection.',
    },
    summary:
      'DJ record room on TanStack Start, Convex, and Cloudflare Workers that syncs Discogs collections, resolves playable tracks, and embeds live playlists.',
    story: [
      'I wanted to listen through my Discogs collection and put a DJ set in order.',
      'I started Crate so DJs can sign in with Discogs, search their records, play tracks through YouTube, and share a playlist. The player on this site follows changes I make in Crate. I’m the main contributor, and another developer has contributed too. MCP support is planned.',
    ],
    highlights: [
      'A custom ConvexCredentials provider binds each Discogs request token to a browser nonce. Access token secrets stay on the server.',
      'Convex verifies YouTube matches in batches of up to 20 searches with quota backoff. Listeners reuse those matches.',
      'Workers and Convex actions use my Discogs SDK. Playlists support private, unlisted, and public visibility with replaceable share links.',
    ],
    stack: [
      tech(
        'TanStack Start',
        'Serves the record room, public /p/ share pages, and /embed/ playlist routes.'
      ),
      tech(
        'React',
        'Renders the collection browser, track queue, and embeddable player.'
      ),
      tech(
        'TypeScript',
        'Types Convex schemas, playlist visibility states, and Discogs sync payloads.'
      ),
      tech(
        'Convex',
        'Stores collections and playlists, runs Discogs ConvexCredentials auth, and batches YouTube lookups.'
      ),
      tech(
        'Cloudflare Workers',
        'Hosts the Vite-bundled application at the edge.'
      ),
      tech(
        'Discogs',
        'Supplies OAuth 1.0a identity, collection sync, and release metadata via @cr8.audio/discogs-sdk.'
      ),
    ],
    links: [
      { label: 'cr8.audio', href: 'https://cr8.audio' },
      { label: 'Crate source', href: 'https://github.com/Cr8-audio/app' },
    ],
  },
  {
    id: 'discogs-sdk',
    evidenceId: 'discogs-sdk',
    kind: 'system',
    title: '@cr8.audio/discogs-sdk',
    shortTitle: 'Discogs SDK',
    year: '2024–Now',
    ownership: 'Creator + maintainer',
    organization: 'Open source',
    relatedProjectId: 'crate',
    summary:
      'Zero-dependency TypeScript client for the Discogs API with OAuth 1.0a, rate-limit backoff, and CI-enforced Cloudflare Workers compatibility.',
    story: [
      'Earlier releases of my Discogs client pulled Node built-ins into the default export and broke Cloudflare Workers builds.',
      'For v3.0.0, I rebuilt the client around fetch, TextEncoder, and btoa, moved the local OAuth callback server into its own export, and removed all runtime dependencies. I maintain the package on npm with provenance publishing enabled.',
    ],
    highlights: [
      'ESLint restricts Node imports and CI scans both edge bundles for built-ins after compilation.',
      'The root exports DiscogsSDK. The ./utils entry exposes rate-limit and error helpers, and ./node isolates NodeAuth.',
      'The client honors Retry-After on 429 responses and throws a typed RateLimitError when retries run out.',
    ],
    stack: [
      tech(
        'TypeScript',
        'Ships strict dual ESM/CJS types for Discogs auth, search, collection, and identity endpoints.'
      ),
      tech(
        'OAuth 1.0a',
        'Signs Discogs requests via Web-standard encoding with pluggable StorageAdapter token persistence.'
      ),
      tech(
        'Cloudflare Workers',
        'Verified by ESLint and CI bundle scans that keep Node built-ins out of root and ./utils exports.'
      ),
      tech(
        'Node.js',
        'Isolated to the optional ./node export for local CLI NodeAuth callback servers.'
      ),
    ],
    links: [
      {
        label: 'npm package',
        href: 'https://www.npmjs.com/package/@cr8.audio/discogs-sdk',
      },
      {
        label: 'Discogs SDK source',
        href: 'https://github.com/Cr8-audio/discogs-sdk',
      },
    ],
  },
];

export const experience: Experience[] = [
  {
    company: 'Builder.io',
    roles: [
      { title: 'GTM Engineer', period: 'Oct 2025–Now' },
      { title: 'Partnerships Engineer', period: 'Dec 2024–Oct 2025' },
      { title: 'Customer Engineer', period: 'Apr 2023–Dec 2024' },
    ],
    summary:
      'Architected the internal AI GTM platform, shipped the v1 Builder CMS MCP server, and built Builder Academy from scratch after starting on customer and partner integrations.',
  },
  {
    company: 'Appnovation',
    roles: [{ title: 'Full-Stack Developer', period: '2021–2023' }],
    summary:
      'Built React and Electron applications and shared design-system tooling with TypeScript, Contentful, and GCP.',
  },
  {
    company: 'Jesta I.S.',
    roles: [{ title: 'Web Developer', period: '2019–2021' }],
    summary:
      'Built enterprise retail software with product and design teams across core operational workflows.',
  },
];

export const expertise = [
  {
    title: 'Zero-to-one scoping',
    description:
      'Define the smallest workflow that resolves the real task, ship it in front of users, and cut scope that does not earn its keep.',
  },
  {
    title: 'AI system boundaries',
    description:
      'Separate model judgment from deterministic server code. Constrain outputs with schemas, evaluate against human-reviewed examples, and gate external actions behind review loops.',
  },
  {
    title: 'Failure-first production systems',
    description:
      'Map data flows, explicit access boundaries, structured failure modes, and recovery paths before scaling automation.',
  },
  {
    title: 'Customer-to-product leverage',
    description:
      'When customers or internal teams hit the same integration friction repeatedly, replace one-off workarounds with reusable tooling.',
  },
];

export const engineeringPractices = [
  {
    title: 'Product scope',
    description:
      'Turn ambiguous workflows into focused first versions, validate against real user tasks, and cut features that obscure the core path.',
  },
  {
    title: 'System architecture',
    description:
      'Define explicit service boundaries, data flows, and failure modes around real latency, cost, and security constraints.',
  },
  {
    title: 'Frontend systems',
    description:
      'Build accessible React interfaces and shared design-system primitives that stay legible as workflows grow.',
  },
  {
    title: 'Backend & auth',
    description:
      'Model relational and reactive schemas with strict ownership rules, input bounds, and explicit authorization boundaries.',
  },
  {
    title: 'AI & MCP engineering',
    description:
      'Route across models by task and latency, enforce schema-constrained outputs and human review gates, and expose MCP only where structured tool boundaries fit.',
  },
  {
    title: 'Operations & delivery',
    description:
      'Automate builds, contract tests, encrypted backups, and recovery procedures so releases stay reversible and failures stay diagnosable.',
  },
];

export const publicLinks = {
  email: 'mailto:ahmed@galite.ai',
  calendar: 'https://calendar.agent-native.com/book/ahmed-2/chat-with-ahmed',
  github: 'https://github.com/paprikaf',
  linkedin: 'https://www.linkedin.com/in/ahmed-felfel-080895/',
  // A playlist from my record collection, shared from Crate. The embed is
  // live: renaming or reordering it in Crate updates it here.
  recordsEmbed: 'https://cr8.audio/embed/44a77fe5-f03c-4409-a1d3-0c8ae0a1cbd1',
  repo: 'https://github.com/paprikaf/site',
};
