import corpus from '../../../content/approved-claims.json';
import { isEvidence } from './evidence';
import type { Report, ReportRow } from './report';
import { SAMPLE_ROLE_TEXT, sampleReport } from './sample-role';
import type { FitEvidence } from './types';

// Only concrete terms associated with a published capability can surface a
// project. Sharing a term never proves the full requirement.
const terms: Record<string, RegExp> = {
  typescript: /\btypescript\b/i,
  react: /\bReact(?:\.js|JS)?\b(?!\s+(?:quickly\s+)?to\b)/,
  nodejs: /\bnode\.?js\b/i,
  nextjs: /\bnext\.?js\b/i,
  'design-systems': /\bdesign systems?\b/i,
  accessibility: /\b(?:accessibility|accessible interfaces|a11y|wcag)\b/i,
  'agent-tooling': /\b(?:ai agents?|agent tools?|agent tooling)\b/i,
  'multi-model-llms': /\b(?:llms?|large language models?|multi-model)\b/i,
  'evaluation-loops': /\b(?:evals?|evaluation (?:cases|loops?|suites?))\b/i,
  'human-review': /\bhuman (?:review|in the loop)\b/i,
  mcp: /\b(?:mcp|model context protocol)\b/i,
  'sdk-design': /\bsdks?\b/i,
  'api-design': /\b(?:api design|design(?:ing)? (?:rest(?:ful)? )?apis?)\b/i,
  'open-source': /\bopen[ -]source\b/i,
  oauth: /\boauth(?:2)?\b/i,
  cloudflare: /\bcloudflare\b(?! workers?\b)/i,
  'cloudflare-workers': /\bcloudflare workers?\b/i,
  'ci-cd': /\bci[ /-]cd\b/i,
  postgresql: /\bpostgres(?:ql)?\b/i,
  'product-discovery': /\b(?:product|customer) discovery\b/i,
  'zero-to-one': /\b(?:zero[ -]to[ -]one|0→1)\b/i,
  recovery: /\b(?:retries|failure recovery|recovery paths)\b/i,
  'rate-limiting': /\brate limit(?:ing|s)?\b/i,
};

const claims = corpus.claims.filter(
  (claim) => claim.public && isEvidence(claim)
);
// Broad tags such as "networking" surface unrelated work for specific
// requirements like operating Kubernetes fleets. Prefer named technologies.
const capabilities = [
  'convex',
  'hubspot',
  'slack',
  'similarweb',
  'revops',
  'discogs',
  'tauri',
  'rust',
  'docker',
  'tailscale',
  'electron',
  'contentful',
  'gcp',
  'prototyping',
  'threejs',
  'drizzle',
];
for (const key of capabilities) {
  terms[key] = new RegExp(`\\b${key}\\b`, 'i');
}

function publishedClaim(id: string): FitEvidence {
  const claim = claims.find((item) => item.id === id);
  if (!isEvidence(claim)) throw new Error('Missing public evidence.');
  return claim;
}

function relatedWork(
  excerpt: string
): Pick<ReportRow, 'relationship' | 'detail' | 'evidence'> {
  const hits = Object.entries(terms).flatMap(([key, pattern]) => {
    const match = pattern.exec(excerpt);
    return match ? [{ key, label: match[0] }] : [];
  });
  const ranked = claims
    .map((claim) => ({
      claim,
      labels: hits
        .filter(({ key }) => claim.capabilities.includes(key))
        .map(({ label }) => label),
    }))
    .sort((a, b) => b.labels.length - a.labels.length);
  const best = ranked[0];
  if (!best?.labels.length) {
    return {
      relationship: 'unknown',
      detail: 'Ask Ahmed for an example of this work.',
      evidence: [],
    };
  }
  const second = ranked.find(({ labels }) =>
    labels.some((label) => !best.labels.includes(label))
  );
  const selected = second ? [best, second] : [best];
  const keywords = [...new Set(selected.flatMap((item) => item.labels))];
  return {
    relationship: 'adjacent',
    detail: `Found related work by matching “${keywords.join('”, “')}” to published skills.`,
    evidence: selected.map((item) => publishedClaim(item.claim.id)),
  };
}

const preferred = /\b(?:preferred|nice[ -]to[ -]have|bonus|a plus|optional)\b/i;
const required = /\b(?:must|required|requires?|minimum|essential)\b/i;
const headings =
  /^(?:what you[’']ll (?:do|bring|need|be doing)|(?:key |your )?responsibilities|your profile|the role|(?:preferred |required |minimum )?(?:qualifications|requirements|skills|experience)|what we[’']re looking for|about (?:you|the role)|nice[ -]to[ -]haves?|bonus|must[ -]haves?):?$/i;
const nonRoleHeading =
  /^(?:benefits(?: and perks)?|perks(?: and benefits)?|compensation(?: and benefits)?|what we offer|about (?:us|the company)|equal (?:employment )?opportunity|how to apply):?$/i;
const bullet = /^(?:[-*•–]|\d+[.)])\s+/;
const jobTitle =
  /\b(?:engineer|developer|designer|specialist|manager|architect|scientist|director|analyst|consultant|recruiter|lead)\b/i;

function selectExcerpts(text: string) {
  const excerpts = new Map<
    string,
    { excerpt: string; priority: ReportRow['priority']; rank: number }
  >();
  let section: ReportRow['priority'] | null = 'inferred';
  let title = '';
  for (const line of text.split('\n')) {
    if (!line) continue;
    if (line.startsWith('[Attached role file ')) {
      section = 'inferred';
      continue;
    }
    if (nonRoleHeading.test(line)) {
      section = null;
      continue;
    }
    if (
      section !== null &&
      !title &&
      !excerpts.size &&
      line.length <= 100 &&
      !bullet.test(line) &&
      !/[.!?]$/.test(line) &&
      (jobTitle.test(line) || /^job title:/i.test(line))
    ) {
      title = line;
      continue;
    }
    if (headings.test(line)) {
      section = preferred.test(line)
        ? 'preferred'
        : required.test(line) || /^requirements/i.test(line)
          ? 'required'
          : 'inferred';
      continue;
    }
    if (section === null) continue;
    for (const part of line
      .replace(bullet, '')
      .split(/(?<=[.!?;])(?<!\b(?:e\.g|i\.e|U\.S|Inc)\.)\s+/i)) {
      const excerpt =
        part.length <= 280
          ? part
          : part
              .slice(0, 281)
              .replace(/\s+\S*$/, '')
              .slice(0, 280);
      if (
        excerpt.length < 8 ||
        !/\p{L}/u.test(excerpt) ||
        excerpts.has(excerpt.toLowerCase())
      )
        continue;
      const priority = preferred.test(excerpt)
        ? 'preferred'
        : required.test(excerpt)
          ? 'required'
          : section;
      const rank =
        Number(bullet.test(line)) +
        (priority === 'required' ? 3 : Number(priority === 'preferred')) +
        Number(
          /\b(?:you|experience|proficien\w*|knowledge|build|design|ship|maintain|own|develop|implement|create|lead|operate|deliver)\b/i.test(
            excerpt
          )
        );
      excerpts.set(excerpt.toLowerCase(), { excerpt, priority, rank });
    }
  }
  const ranked = [...excerpts.values()].sort((a, b) => b.rank - a.rank);
  return { title, selected: ranked.slice(0, 6) };
}

export function localReport(text: string): Report | null {
  if (text === SAMPLE_ROLE_TEXT)
    return sampleReport(publishedClaim, corpus.version);

  const { title, selected } = selectExcerpts(text);
  const rows = selected.map(({ excerpt, priority }) => ({
    excerpt,
    priority,
    ...relatedWork(excerpt),
  }));
  if (!rows.length) return null;
  const gap = rows.find((row) => row.relationship === 'unknown') ?? rows[0];
  const topic =
    gap.excerpt.length > 100
      ? gap.excerpt.slice(0, 99).trimEnd() + '…'
      : gap.excerpt.replace(/[.;]$/, '');
  const example = rows.find((row) => row.evidence.length)?.evidence[0];
  return {
    kind: 'local',
    title: title || 'Your role',
    rows,
    evidenceVersion: corpus.version,
    questions: [
      `What experience can you share for “${topic}”?`,
      example
        ? `Which part of ${example.title} did you own, and how would that work transfer to this role?`
        : 'Which project would you walk us through to show your most relevant experience?',
      'What was the hardest trade-off in that work, and how did you check the outcome?',
    ],
  };
}
