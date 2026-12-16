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
  image?: { src: string; alt: string };
  stack: TechItem[];
  links: PortfolioLink[];
};

export type Experience = {
  company: string;
  roles: { title: string; period: string }[];
  summary: string;
};

export const projects: Project[] = [
  {
    id: '3p',
    ownership: 'Built',
    facets: ['built'],
    organization: 'Technical advisory',
    title: '3P Packaging Platform',
    summary:
      'I built a 3D bottle and cap configurator in English and French, plus a separate app for factory maintenance and production.',
    image: {
      src: '/work/3p.webp',
      alt: 'The 3P configurator shows a black Dorka PET bottle and its FT21/29 cap in an exploded view.',
    },
    stack: [
      tech('TanStack Start', 'Prerenders the bilingual packaging site.'),
      tech('React', 'Connects the bottle and cap controls to the preview.'),
      tech('TypeScript', 'Defines the data for bottle and cap options.'),
      tech('Three.js', 'Renders the configurable bottle and cap in 3D.'),
      tech('Cloudflare Workers', 'Serves the public packaging site.'),
      tech(
        'Convex',
        'Stores maintenance and production records for the factory.'
      ),
    ],
    links: [{ label: 'Explore 3P', href: 'https://3p-packaging.tn' }],
  },
  {
    id: 'crate',
    ownership: 'Building',
    facets: ['built', 'building'],
    organization: 'Independent',
    title: 'Crate',
    summary:
      'Crate connects to Discogs so I can search my collection, listen to tracks, and share or embed a playlist.',
    image: {
      src: '/work/crate.webp',
      alt: 'Crate’s record room landing page, with a vinyl record and the option to connect a Discogs collection.',
    },
    stack: [
      tech(
        'TanStack Start',
        'Serves the record room and its embeddable playlists.'
      ),
      tech('React', 'Renders the collection browser and playlist player.'),
      tech(
        'TypeScript',
        'Keeps release data consistent with the Discogs client.'
      ),
      tech('Convex', 'Stores playlists and collection data.'),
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
    id: 'mcp',
    ownership: 'Built',
    facets: ['built'],
    organization: 'Builder.io',
    title: 'Builder CMS MCP Server',
    summary:
      'I built and launched the first production version. AI clients use it to inspect Builder content models and create or update CMS entries.',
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
        label: 'Documentation',
        href: 'https://www.builder.io/c/docs/mcp-builder-server',
      },
    ],
  },
  {
    id: 'academy',
    ownership: 'Built',
    facets: ['built'],
    organization: 'Builder.io',
    title: 'Builder Academy',
    summary:
      'I built the course platform, progress tracking, and integrations. Another team maintains it now.',
    image: {
      src: '/work/academy.webp',
      alt: 'Builder Academy’s course catalog, showing courses on frontend development and visual CMS workflows.',
    },
    stack: [
      tech('React', 'Renders the learner interface and progress views.'),
      tech('TypeScript', 'Defines course and progress data.'),
      tech('Builder.io', 'Connects Academy to the Builder content platform.'),
    ],
    links: [{ label: 'Visit Academy', href: 'https://academy.builder.io' }],
  },
  {
    id: 'operational-ai',
    ownership: 'Current work',
    facets: ['building'],
    organization: 'Builder.io',
    title: 'Internal AI GTM Platform',
    summary:
      'Sales reps use the platform to research accounts and triage leads in Slack. I tested the agent’s decisions against theirs before automating HubSpot follow-ups.',
    stack: [
      tech(
        'Multi-model LLMs',
        'I choose models by task, response time, and test results.'
      ),
      tech('TypeScript', 'Connects account research to outreach tools.'),
      tech('HubSpot', 'Enrolls qualified leads in follow-up sequences.'),
      tech('Slack', 'Lets reps review how the agent sorts leads.'),
      tech('Exa', 'Finds web sources for account research.'),
      tech('Clay', 'Enriches account and contact records.'),
      tech('Apollo', 'Supplies contact data for target accounts.'),
    ],
    links: [{ label: 'Résumé', href: '/resume#operational-ai' }],
  },
  {
    id: 'discogs-sdk',
    ownership: 'Creator + maintainer',
    facets: ['built'],
    organization: 'Open source',
    title: '@cr8.audio/discogs-sdk',
    summary:
      'I wrote and maintain the TypeScript client Crate uses to sign Discogs requests, search releases, and browse collections.',
    stack: [
      tech('TypeScript', 'Defines request and response types for Discogs.'),
      tech('OAuth 1.0a', 'Signs requests for access to a Discogs account.'),
      tech(
        'Cloudflare Workers',
        'Runs the main package without Node.js dependencies.'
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
    id: 'numedia',
    ownership: 'Built',
    facets: ['built'],
    organization: 'Technical advisory',
    title: 'Numedia E-commerce & Infrastructure',
    summary:
      'I moved Numedia’s storefront and PostgreSQL database to Ubuntu, set up Cloudflare, and automated encrypted backups.',
    image: {
      src: '/work/numedia.webp',
      alt: 'Numedia’s French-language storefront displays computer accessories, appliances, and prices in Tunisian dinars.',
    },
    stack: [
      tech('Next.js', 'Runs Numedia’s storefront.'),
      tech('PostgreSQL', 'Stores the storefront’s product catalog.'),
      tech('Docker', 'Packages the storefront for deployment.'),
      tech('Cloudflare', 'Handles HTTPS and serves product images.'),
      tech('Ubuntu Linux', 'Hosts the storefront and its database.'),
    ],
    links: [],
  },
  {
    id: 'galite',
    ownership: 'Building',
    facets: ['built', 'building'],
    organization: 'Independent',
    title: 'Galite',
    summary:
      'I’m building a Mac app that turns notes and AI sessions into a work profile. Its MCP server lets you share that profile with AI tools you authorize.',
    image: {
      src: '/work/galite.webp',
      alt: 'The Galite desktop app site shows how notes and AI sessions connect to a work profile.',
    },
    stack: [
      tech('Tauri', 'Packages Galite as a desktop application.'),
      tech('Rust', 'Implements the native side of the desktop app.'),
      tech('React', 'Renders the Mac app’s interface.'),
      tech('Convex', 'Stores the work context selected for Galite.'),
      tech('MCP', 'Makes selected context available to authorized AI clients.'),
    ],
    links: [{ label: 'Open Galite', href: 'https://galite.ai/' }],
  },
  {
    id: 'agent-native',
    ownership: 'Contributor',
    facets: ['contributed'],
    organization: 'Open source',
    title: 'Agent Native',
    summary:
      'I contributed approval screens, meeting capture and history, OAuth link detection, and controls for managing team roles.',
    stack: [
      tech('TypeScript', 'Defines team roles and meeting records.'),
      tech('React', 'Renders approval flows and meeting history.'),
      tech('OAuth', 'I added detection for sign-in links in terminal output.'),
      tech('GitHub', 'My changes are in the public pull request history.'),
    ],
    links: [
      {
        label: 'Merged pull requests',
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
      'I’m building a travel log that maps stays and estimates days toward visa and tax residency limits. Its AI assistant can answer questions about the same trips.',
    image: {
      src: '/work/nomad.webp',
      alt: 'Nomad’s presence dashboard maps stays and shows visa-day counts and upcoming limits.',
    },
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
        label: 'Community page',
        href: 'https://www.agent-native.com/apps/community/nomad/',
      },
    ],
  },
];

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
    roles: [
      { title: 'GTM Engineer', period: 'Oct 2025—Now' },
      { title: 'Partnerships Engineer', period: 'Dec 2024—Oct 2025' },
      { title: 'Customer Engineer', period: 'Apr 2023—Dec 2024' },
    ],
    summary:
      'Helped customers and partners integrate Builder. Now I build tools for the sales team.',
  },
  {
    company: 'Appnovation',
    roles: [{ title: 'Full-Stack Developer', period: '2021—2023' }],
    summary:
      'Built React and Electron apps and shared design-system tools with TypeScript, Contentful, and GCP.',
  },
  {
    company: 'Jesta I.S.',
    roles: [{ title: 'Web Developer', period: '2019—2021' }],
    summary: 'Built retail software with the product and design teams.',
  },
];

export const expertise = [
  {
    title: 'First versions',
    description:
      'I start with one task, watch people use the first version, and adjust it.',
  },
  {
    title: 'AI systems',
    description:
      'I test agent decisions against examples that people have reviewed.',
  },
  {
    title: 'Production systems',
    description: 'I log failures and plan how to recover from them.',
  },
  {
    title: 'Customer work',
    description:
      'When customers hit the same snag, I look for a fix they can all use.',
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
