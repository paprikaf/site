import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  approvedEvidence,
  approvedEvidenceSchema,
} from '../../server/role-fit/evidence';
import { experience, projects } from '../../src/data/portfolio';

describe('approved public evidence', () => {
  it('is schema-valid, public, atomic, and uniquely addressable', () => {
    expect(approvedEvidenceSchema.safeParse(approvedEvidence).success).toBe(
      true
    );
    expect(approvedEvidence.claims.length).toBeGreaterThanOrEqual(10);
    expect(new Set(approvedEvidence.claims.map((claim) => claim.id)).size).toBe(
      approvedEvidence.claims.length
    );

    for (const claim of approvedEvidence.claims) {
      expect(claim.public).toBe(true);
      expect(claim.claim).not.toContain('\n');
      expect(claim.capabilities.length).toBeGreaterThan(0);
      expect(new Set(claim.capabilities).size).toBe(claim.capabilities.length);
      expect(new Set(claim.sources.map((source) => source.id)).size).toBe(
        claim.sources.length
      );

      for (const source of claim.sources) {
        if (source.url) {
          expect(new URL(source.url).protocol).toBe('https:');
        }
      }
    }
  });

  it('keeps self-stated ownership separate from public artifacts', () => {
    const academyOwnership = approvedEvidence.claims.find(
      (claim) => claim.id === 'builder-academy-built'
    );

    expect(
      academyOwnership?.sources.map((source) => source.provenance)
    ).toEqual(
      expect.arrayContaining(['ahmed-published-claim', 'public-artifact'])
    );
  });

  it('contains bounded technical evidence beyond job titles', () => {
    const appnovation = approvedEvidence.claims.find(
      (claim) => claim.id === 'appnovation-product-engineering'
    );
    const jesta = approvedEvidence.claims.find(
      (claim) => claim.id === 'jesta-enterprise-retail'
    );

    expect(appnovation?.capabilities).toEqual(
      expect.arrayContaining(['react', 'electron', 'typescript'])
    );
    expect(jesta?.capabilities).toEqual(
      expect.arrayContaining(['enterprise-software', 'product-collaboration'])
    );
  });

  it('uses the same Builder.io roles and dates across the site and agent sources', () => {
    const roles = [
      'GTM Engineer — Applied AI & Internal Systems (Oct 2025–Now)',
      'Partnerships Engineer — MCP & Ecosystem Engineering (Dec 2024–Oct 2025)',
      'Customer Engineer — Product Enablement & Builder Academy (Apr 2023–Dec 2024)',
    ];
    const builder = experience.find((entry) => entry.company === 'Builder.io');
    expect(
      builder?.roles.map(({ title, period }) => `${title} (${period})`)
    ).toEqual(roles);
    const progression = approvedEvidence.claims.find(
      (claim) => claim.id === 'builder-role-progression'
    );
    for (const source of [
      progression?.claim,
      readFileSync('public/evidence.md', 'utf8'),
      readFileSync('public/llms.txt', 'utf8'),
    ]) {
      for (const role of roles) expect(source).toContain(role);
    }
  });

  it('keeps the published project stacks distinct', () => {
    const stack = (id: string) =>
      projects
        .find((project) => project.id === id)
        ?.stack.map((item) => item.name);
    expect(stack('3p')).toEqual([
      'TanStack Start',
      'React',
      'TypeScript',
      'Three.js',
      'Cloudflare Workers',
      'Convex',
    ]);
    expect(stack('numedia')).toEqual([
      'Next.js',
      'Payload CMS',
      'PostgreSQL',
      'Docker',
      'Cloudflare',
      'Ubuntu Linux',
    ]);
    expect(stack('mcp')).toEqual([
      'MCP',
      'TypeScript',
      'Node.js',
      'OAuth',
      'Builder API',
    ]);
    expect(stack('academy')).toEqual([
      'React',
      'TypeScript',
      'Convex',
      'Builder.io',
    ]);
    expect(stack('operational-ai')).toEqual([
      'Multi-model LLMs',
      'TypeScript',
      'HubSpot',
      'Slack',
      'Exa',
      'Clay',
      'Apollo',
    ]);
  });

  it('rejects duplicate claim IDs', () => {
    const duplicate = structuredClone(approvedEvidence);
    duplicate.claims.push(structuredClone(duplicate.claims[0]!));

    expect(approvedEvidenceSchema.safeParse(duplicate).success).toBe(false);
  });
});
