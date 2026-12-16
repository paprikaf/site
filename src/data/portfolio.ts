import type { WorkFacet } from '@/features/work/facets';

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
  GitHub: { icon: 'github', color: '#565966' },
  'TanStack Start': { icon: 'tanstack', color: '#b97023' },
  'Three.js': { icon: 'threejs', color: '#565963' },
  'Cloudflare Workers': { icon: 'workers', color: '#e57829' },
  Convex: { icon: 'convex', color: '#d95837' },
  Discogs: { icon: 'discogs', color: '#535653' },
  'OAuth 1.0a': { icon: 'oauth', color: '#75629a' },
  npm: { icon: 'npm', color: '#cb3837' },
  'Agent Native': { icon: 'agent-native', color: '#725a91' },
  'Multi-model AI SDK': { icon: 'routing', color: '#826095' },
  Drizzle: { icon: 'drizzle', color: '#678528' },
  Tauri: { icon: 'tauri', color: '#159aaa' },
  Rust: { icon: 'rust', color: '#aa6244' },
  'Next.js': { icon: 'nextjs', color: '#555962' },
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

export type Project = {
  id: string;
  ownership: string;
  /** Filter buckets; `ownership` stays the human label shown on the row. */
  facets: WorkFacet[];
  organization: string;
  title: string;
  summary: string;
  tags: string[];
  stack: TechItem[];
  links: PortfolioLink[];
};

export type Experience = {
  company: string;
  period: string;
  title: string;
  roleProgression?: string[];
  summary: string;
};

export const projects: Project[] = [
  {
    id: 'mcp',
    ownership: 'Built',
    facets: ['built'],
    organization: 'Builder.io',
    title: 'Builder CMS MCP Server',
    summary:
      'Builder’s MCP server lets AI clients inspect models and create or update CMS content. I built and launched the first production version. A broader team owns it now.',
    tags: ['MCP', 'Content APIs', 'Agent tooling'],
    stack: [
      tech('MCP', 'Exposes Builder content tools to compatible AI clients.'),
      tech('TypeScript', 'Defines the inputs and outputs of the CMS tools.'),
      tech('Node.js', 'Runs the server that handles tool calls.'),
      tech(
        'Builder API',
        'Reads content models and creates or updates CMS entries.'
      ),
    ],
    links: [
      {
        label: 'Read the public docs',
        href: 'https://www.builder.io/c/docs/mcp-builder-server',
      },
    ],
  },
  {
    id: 'operational-ai',
    ownership: 'Current work',
    facets: ['building'],
    organization: 'Builder.io',
    title: 'AI GTM platform',
    summary:
      'I built Builder’s internal AI GTM platform from scratch. All sales reps use it daily, alongside SDRs and marketing, for multi-model ICP and territory generation, account and contact enrichment, prioritized product signals, and outbound actions. An automated inbound agent handles lead enrichment, triage, and HubSpot sequences from Slack.',
    tags: ['HubSpot', 'Clay + enrichment', 'AI agents', 'Sales workflows'],
    stack: [
      tech(
        'Multi-model LLMs',
        'Routes research and triage tasks to different models.'
      ),
      tech(
        'TypeScript',
        'Connects research, enrichment, and outbound actions.'
      ),
      tech('HubSpot', 'Enrolls qualified leads in follow-up sequences.'),
      tech('Slack', 'Brings incoming leads into the triage workflow.'),
      tech('Exa', 'Finds web sources for account research.'),
      tech('Clay', 'Enriches account and contact records.'),
      tech('Apollo', 'Supplies contact data for target accounts.'),
    ],
    links: [{ label: 'Read the GTM work', href: '/resume#resume-work-title' }],
  },
  {
    id: 'academy',
    ownership: 'Built',
    facets: ['built'],
    organization: 'Builder.io',
    title: 'Builder Academy',
    summary:
      'I built Builder Academy and owned its application engineering from the start, including learner progress and integrations. Enablement and content teammates contributed later. A broader team maintains it today.',
    tags: ['Learning platform', 'Onboarding + certification', 'Live product'],
    stack: [
      tech('React', 'Renders the learner interface and progress views.'),
      tech(
        'TypeScript',
        'Types the learning application and its integrations.'
      ),
      tech('Builder.io', 'Connects Academy to the Builder content platform.'),
    ],
    links: [{ label: 'Visit Academy', href: 'https://academy.builder.io' }],
  },
  {
    id: '3p',
    ownership: 'Built',
    facets: ['built'],
    organization: 'Technical advisory',
    title: '3P Packaging Platform',
    summary:
      'I built a bilingual site where packaging buyers can configure a bottle and cap in 3D. I also shipped the factory’s internal app for maintenance and manufacturing.',
    tags: ['3D configuration', 'Manufacturing', 'Live product'],
    stack: [
      tech('TanStack Start', 'Prerenders the bilingual packaging site.'),
      tech('React', 'Connects the bottle and cap controls to the preview.'),
      tech('TypeScript', 'Types the configurator and factory application.'),
      tech('Three.js', 'Renders the configurable bottle and cap in 3D.'),
      tech('Cloudflare Workers', 'Serves the public packaging site.'),
      tech(
        'Convex',
        'Powers the private factory maintenance and production app.'
      ),
    ],
    links: [{ label: 'Explore 3P', href: 'https://3p-packaging.tn' }],
  },
  {
    id: 'discogs-sdk',
    ownership: 'Creator + maintainer',
    facets: ['built'],
    organization: 'Open source',
    title: '@cr8.audio/discogs-sdk',
    summary:
      'I created and maintain a TypeScript SDK for the Discogs API. It supports OAuth, search, collections, and identity.',
    tags: ['TypeScript SDK', 'OAuth', 'API design'],
    stack: [
      tech(
        'TypeScript',
        'Types the Discogs client, its inputs, and its responses.'
      ),
      tech('OAuth 1.0a', 'Signs requests for access to a Discogs account.'),
      tech(
        'Cloudflare Workers',
        'Supports the package root in a Workers runtime.'
      ),
      tech('npm', 'Distributes the SDK as @cr8.audio/discogs-sdk.'),
    ],
    links: [
      {
        label: 'View on npm',
        href: 'https://www.npmjs.com/package/@cr8.audio/discogs-sdk',
      },
      {
        label: 'View source',
        href: 'https://github.com/Cr8-audio/discogs-sdk',
      },
    ],
  },
  {
    id: 'crate',
    ownership: 'Building',
    facets: ['built', 'building'],
    organization: 'Independent',
    title: 'Crate',
    summary:
      'I’m building Crate, a record room for DJs. Sign in with Discogs and your collection becomes something you can search, play, and shape into playlists you can share by link or embed, like the one on this page. Next, it becomes an MCP server so the same tools work from any AI client.',
    tags: ['DJ tools', 'Discogs', 'Live product'],
    stack: [
      tech(
        'TanStack Start',
        'Serves the record room and its embeddable playlists.'
      ),
      tech('React', 'Renders the collection browser and playlist player.'),
      tech(
        'TypeScript',
        'Types record data across the app and Discogs client.'
      ),
      tech('Convex', 'Stores the record room’s application data.'),
      tech('Cloudflare Workers', 'Hosts the Crate application.'),
      tech(
        'Discogs',
        'Provides the signed-in DJ’s collection and release details.'
      ),
    ],
    links: [
      { label: 'Open Crate', href: 'https://cr8.audio' },
      { label: 'View source', href: 'https://github.com/Cr8-audio/app' },
    ],
  },
  {
    id: 'agent-native',
    ownership: 'Contributor',
    facets: ['contributed'],
    organization: 'Open source',
    title: 'Agent Native',
    summary:
      'I’ve contributed to Builder’s Agent Native across approval flows, meeting capture and history, OAuth URL detection, and org role controls.',
    tags: ['Agent frameworks', 'Product contribution', 'Open source'],
    stack: [
      tech('TypeScript', 'Carries org roles and meeting data through the app.'),
      tech('React', 'Renders approval flows and meeting history.'),
      tech('OAuth', 'Detects authorization URLs in agent workflows.'),
      tech('GitHub', 'Records the merged changes in the public repository.'),
    ],
    links: [
      {
        label: 'View merged contributions',
        href: 'https://github.com/BuilderIO/agent-native/pulls?q=is%3Apr+is%3Amerged+author%3Apaprikaf',
      },
    ],
  },
  {
    id: 'nomad',
    ownership: 'Building',
    facets: ['built', 'building'],
    organization: 'Open source',
    title: 'Nomad',
    summary:
      'I’m building Nomad for people who live across borders — travel history against visa and tax-day clocks, with an agent on the same record. Built on Agent Native. Not legal or tax advice.',
    tags: ['Residency', 'Tax presence', 'Agent-native'],
    stack: [
      tech('Agent Native', 'Connects the travel record to its agent.'),
      tech('TypeScript', 'Models trip dates and stay calculations.'),
      tech(
        'Multi-model AI SDK',
        'Gives the travel agent access to multiple models.'
      ),
      tech('Drizzle', 'Queries the stored travel records.'),
    ],
    links: [
      {
        label: 'View on GitHub',
        href: 'https://github.com/paprikaf/nomad',
      },
      {
        label: 'Open community page',
        href: 'https://www.agent-native.com/apps/community/nomad/',
      },
    ],
  },
  {
    id: 'galite',
    ownership: 'Building',
    facets: ['built', 'building'],
    organization: 'Independent',
    title: 'Galite',
    summary:
      'I’m building an early product for organizing meeting notes, decisions, and follow-ups.',
    tags: ['Early stage', 'Agent-native', 'Personal systems'],
    stack: [
      tech('Tauri', 'Packages Galite as a desktop application.'),
      tech('Rust', 'Implements the native side of the desktop app.'),
      tech('React', 'Renders the desktop interface for work context.'),
      tech('Convex', 'Stores the work context selected for Galite.'),
      tech('MCP', 'Makes selected context available to authorized AI clients.'),
    ],
    links: [{ label: 'Open Galite', href: 'https://galite.ai/' }],
  },
];

export const privateInfrastructure = {
  title: 'Private client infrastructure',
  summary:
    'I migrated a production application and its database to an Ubuntu host, restricted network access, and automated encrypted backups.',
  stack: [
    tech('Next.js', 'Runs the migrated client application.'),
    tech('PostgreSQL', 'Holds the application’s production data.'),
    tech('Docker', 'Runs the application containers on the host.'),
    tech('Cloudflare', 'Terminates TLS at the edge and verifies the origin.'),
    tech('Ubuntu Linux', 'Hosts the migrated production workload.'),
  ],
};

export const siteStack: TechItem[] = [
  tech('React', 'Renders the portfolio and interactive role comparison.'),
  tech('TypeScript', 'Types the shared evidence and role-fit responses.'),
  tech('TanStack Router', 'Routes pages and keeps work filters in the URL.'),
  tech('MCP', 'Exposes published portfolio evidence to AI clients.'),
  tech('AI SDK', 'Streams the role comparison against approved evidence.'),
  tech('WebGPU', 'Renders the loading animation during role comparison.'),
  tech('Vercel', 'Serves the site and its API functions.'),
];

export const experience: Experience[] = [
  {
    company: 'Builder.io',
    period: '2023—Now',
    title: 'GTM Engineer',
    roleProgression: [
      'Customer Engineer',
      'Partner Enablement Engineer',
      'GTM Engineer',
    ],
    summary:
      'Built an internal AI GTM platform from scratch, used daily by all sales reps and also by SDRs and marketing. Earlier work included customer engineering, partner enablement, Builder Academy, and the first production Builder CMS MCP server.',
  },
  {
    company: 'Appnovation',
    period: '2021—2023',
    title: 'Full-Stack Developer',
    summary:
      'Built React and Electron applications and shared design-system tooling with TypeScript, Contentful, and GCP.',
  },
  {
    company: 'Jesta I.S.',
    period: '2019—2021',
    title: 'Web Developer',
    summary:
      'Built enterprise retail software and worked with product and design on business-critical workflows.',
  },
];

export const expertise = [
  {
    number: '01',
    title: '0→1 product engineering',
    description:
      'Scope and build the first useful version, then improve it from real use.',
  },
  {
    number: '02',
    title: 'AI systems',
    description:
      'Design agent workflows around orchestration, authoritative context, evaluation, human review, and recovery.',
  },
  {
    number: '03',
    title: 'Production systems',
    description: 'Add logging, recovery, and evaluation to the systems I ship.',
  },
  {
    number: '04',
    title: 'Turning customer problems into products',
    description:
      'Turn repeated customer problems into reusable software instead of one-off fixes.',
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
