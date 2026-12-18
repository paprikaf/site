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
      'galite',
      'nomad',
      'agent-native',
      'operational-ai',
      'portfolio',
      'numedia',
      'mcp',
      'academy',
      'crate',
      'discogs-sdk',
    ]);
    expect(filterProjects('products').map((p) => p.id)).toEqual([
      '3p',
      'galite',
      'nomad',
      'numedia',
      'academy',
      'crate',
    ]);
    expect(filterProjects('systems').map((p) => p.id)).toEqual([
      'agent-native',
      'operational-ai',
      'portfolio',
      'mcp',
      'discogs-sdk',
    ]);
  });

  it('keeps the curated homepage and inspected artifacts consistent', () => {
    expect(
      projects
        .filter((project) => project.featured)
        .map((project) => project.id)
    ).toEqual(['operational-ai', 'mcp', 'academy']);
    expect(projects.find((project) => project.id === 'numedia')?.links).toEqual(
      [{ label: 'numedia.tn', href: 'https://www.numedia.tn/' }]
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
