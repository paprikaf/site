import { approvedEvidence, type ApprovedClaim } from '../role-fit/evidence.js';

/**
 * Read-only lookups over the approved public claim set.
 *
 * Everything here is already published on paprikaf.com. Nothing in this module
 * may reach private evidence, so the MCP endpoint can stay unauthenticated.
 */

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'any',
  'are',
  'as',
  'at',
  'be',
  'by',
  'did',
  'do',
  'does',
  'for',
  'from',
  'has',
  'have',
  'he',
  'his',
  'how',
  'in',
  'is',
  'it',
  'its',
  'of',
  'on',
  'or',
  'that',
  'the',
  'their',
  'them',
  'they',
  'this',
  'to',
  'was',
  'what',
  'when',
  'where',
  'which',
  'who',
  'with',
  'work',
  'worked',
  'ahmed',
  'felfel',
]);

export type ProfileSearchHit = {
  claim: ApprovedClaim;
  score: number;
};

export type ProjectSummary = {
  projectId: string;
  title: string;
  organization: string;
  ownership: string;
  status: string;
  capabilities: string[];
  claimIds: string[];
  links: Array<{ label: string; url: string }>;
};

const PRESERVED_SYMBOL_TOKENS = new Set(['c++', 'c#', 'f#', '.net']);

function normalizeToken(raw: string): string {
  if (PRESERVED_SYMBOL_TOKENS.has(raw)) {
    return raw;
  }
  return raw.replace(/^[.+#]+|[.+#]+$/g, '');
}

function tokenize(query: string): string[] {
  return [
    ...new Set(
      query
        .toLowerCase()
        .split(/[^a-z0-9+#.]+/)
        .map(normalizeToken)
        .filter(
          (token) =>
            (token.length >= 2 || PRESERVED_SYMBOL_TOKENS.has(token)) &&
            !STOP_WORDS.has(token)
        )
    ),
  ];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsToken(field: string, token: string): boolean {
  if (PRESERVED_SYMBOL_TOKENS.has(token)) {
    const pattern = new RegExp(
      `(^|[^a-z0-9+#.])${escapeRegExp(token)}($|[^a-z0-9+#.])`
    );
    return pattern.test(field);
  }

  if (token.length <= 3) {
    return new RegExp(`\\b${escapeRegExp(token)}\\b`).test(field);
  }
  return new RegExp(`\\b${escapeRegExp(token)}`).test(field);
}

function haystack(claim: ApprovedClaim): string {
  return [
    claim.title,
    claim.organization,
    claim.claim,
    claim.ownership,
    claim.status,
    claim.capabilities.join(' ').replace(/-/g, ' '),
    claim.caveats.join(' '),
  ]
    .join(' ')
    .toLowerCase();
}

/**
 * Deterministic keyword scoring. The approved corpus is small enough that this
 * beats embeddings on both predictability and cost, and it never invents a hit.
 */
export function searchProfile(query: string, limit = 6): ProfileSearchHit[] {
  const tokens = tokenize(query);
  const safeLimit = Math.min(Math.max(limit, 1), 20);

  if (tokens.length === 0) {
    return [];
  }

  const hits = approvedEvidence.claims
    .map((claim) => {
      const text = haystack(claim);
      const title = claim.title.toLowerCase();
      const capabilities = claim.capabilities
        .join(' ')
        .replace(/-/g, ' ')
        .toLowerCase();

      let score = 0;
      for (const token of tokens) {
        if (containsToken(capabilities, token)) score += 3;
        if (containsToken(title, token)) score += 2;
        if (containsToken(text, token)) score += 1;
      }

      return { claim, score };
    })
    .filter((hit) => hit.score > 0);

  hits.sort(
    (a, b) => b.score - a.score || a.claim.id.localeCompare(b.claim.id)
  );
  return hits.slice(0, safeLimit);
}

export function getClaim(claimId: string): ApprovedClaim | undefined {
  return approvedEvidence.claims.find((claim) => claim.id === claimId);
}

export function listClaimIds(): string[] {
  return approvedEvidence.claims.map((claim) => claim.id);
}

const PROJECT_DISPLAY_TITLES: Record<string, string> = {
  portfolio: 'paprikaf.com',
};

/** One row per project, folding together the claims that describe it. */
export function listProjects(): ProjectSummary[] {
  const byProject = new Map<
    string,
    ProjectSummary & {
      rankedLinks: Array<{ label: string; url: string; independent: boolean }>;
    }
  >();

  for (const claim of approvedEvidence.claims) {
    const projectId = claim.projectId ?? claim.id;
    const existing = byProject.get(projectId);

    const rankedLinks = claim.sources
      .filter((source) => source.url !== undefined)
      .map((source) => ({
        label: source.label,
        url: source.url as string,
        independent: source.provenance !== 'ahmed-published-claim',
      }));

    if (!existing) {
      byProject.set(projectId, {
        projectId,
        title: PROJECT_DISPLAY_TITLES[projectId] ?? claim.title,
        organization: claim.organization,
        ownership: claim.ownership,
        status: claim.status,
        capabilities: [...claim.capabilities],
        claimIds: [claim.id],
        links: [],
        rankedLinks,
      });
      continue;
    }

    existing.claimIds.push(claim.id);
    for (const capability of claim.capabilities) {
      if (!existing.capabilities.includes(capability)) {
        existing.capabilities.push(capability);
      }
    }
    for (const link of rankedLinks) {
      const seen = existing.rankedLinks.find(
        (current) => current.url === link.url
      );
      if (!seen) {
        existing.rankedLinks.push(link);
      } else if (link.independent && !seen.independent) {
        seen.independent = true;
      }
    }
  }

  return [...byProject.values()].map(({ rankedLinks, ...project }) => ({
    ...project,
    links: rankedLinks
      .slice()
      .sort((a, b) => Number(b.independent) - Number(a.independent))
      .map(({ label, url }) => ({ label, url })),
  }));
}

export function listCapabilities(): Array<{
  capability: string;
  claimIds: string[];
}> {
  const byCapability = new Map<string, string[]>();

  for (const claim of approvedEvidence.claims) {
    for (const capability of claim.capabilities) {
      const claimIds = byCapability.get(capability) ?? [];
      claimIds.push(claim.id);
      byCapability.set(capability, claimIds);
    }
  }

  return [...byCapability.entries()]
    .map(([capability, claimIds]) => ({ capability, claimIds }))
    .sort((a, b) => a.capability.localeCompare(b.capability));
}

export function evidenceMeta(): { version: string; reviewedAt: string } {
  return {
    version: approvedEvidence.version,
    reviewedAt: approvedEvidence.reviewedAt,
  };
}
