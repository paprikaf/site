import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { projects } from '../../src/data/portfolio';
import { filterProjects, workFilters } from '../../src/features/work/facets';
import vercel from '../../vercel.json';

describe('work index', () => {
  it('partitions every project into exactly one collection, in index order', () => {
    expect(
      workFilters.map(({ label, projects }) => [label, projects.length])
    ).toEqual([
      ['All', 11],
      ['Sites & apps', 6],
      ['Systems', 5],
    ]);
    expect(filterProjects().map((p) => p.id)).toEqual([
      '3p',
      'mcp',
      'operational-ai',
      'crate',
      'discogs-sdk',
      'academy',
      'numedia',
      'galite',
      'nomad',
      'agent-native',
      'portfolio',
    ]);
    expect(filterProjects('products').map((p) => p.id)).toEqual([
      '3p',
      'crate',
      'academy',
      'numedia',
      'galite',
      'nomad',
    ]);
    expect(filterProjects('systems').map((p) => p.id)).toEqual([
      'mcp',
      'operational-ai',
      'discogs-sdk',
      'agent-native',
      'portfolio',
    ]);
  });

  it('keeps the curated homepage and inspected artifacts consistent', () => {
    expect(
      projects
        .filter((project) => project.featured)
        .map((project) => project.id)
    ).toEqual(['3p', 'mcp', 'crate']);
    expect(projects.find((project) => project.id === 'numedia')?.links).toEqual(
      []
    );
    for (const project of projects) {
      expect(project.evidenceId).toBe(project.id);
      expect(project.highlights).toHaveLength(3);
      expect(project.stack.length).toBeGreaterThan(0);
      if (project.image)
        expect(existsSync('public' + project.image.src)).toBe(true);
    }
  });

  it('rewrites only the work page and preserves static screenshots', () => {
    expect(
      vercel.rewrites.filter((rule) => rule.source.startsWith('/work'))
    ).toEqual([{ source: '/work', destination: '/index.html' }]);
  });
});
