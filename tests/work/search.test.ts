import { describe, expect, it } from 'vitest';
import { projects } from '../../src/data/portfolio';
import {
  changeFilter,
  selectProject,
  stepProject,
  validateWorkSearch,
  workSelection,
} from '../../src/features/work/search';

describe('work search', () => {
  it('defaults to 3P and ignores stale facets, arrays and invalid search values', () => {
    for (const raw of [
      {},
      { filter: 'unknown', project: 'missing' },
      { filter: ['products'], project: 3 },
      { work: 'contributed' },
    ]) {
      const state = workSelection(validateWorkSearch(raw));
      expect(state.filter).toBe('all');
      expect(state.project.id).toBe('3p');
    }
    expect(
      workSelection(validateWorkSearch({ project: 'crate', filter: 'other' }))
        .project.id
    ).toBe('crate');
  });
  it('handles deep links and picks the first eligible project if the URL conflicts', () => {
    const valid = workSelection(
      validateWorkSearch({ filter: 'systems', project: 'discogs-sdk' })
    );
    expect(valid.project.id).toBe('discogs-sdk');
    expect(valid.index).toBe(4);
    for (const project of ['crate', undefined, 'unknown']) {
      expect(
        workSelection(validateWorkSearch({ filter: 'systems', project }))
          .project.id
      ).toBe('agent-native');
    }
  });
  it('retains matching selections on filter changes and falls back for mismatches', () => {
    const crate = changeFilter({ project: 'crate' }, 'products');
    expect(crate).toEqual({ filter: 'products', project: 'crate' });
    expect(changeFilter(crate, 'systems')).toEqual({
      filter: 'systems',
      project: 'agent-native',
    });
    expect(changeFilter(crate, 'all')).toEqual({ project: 'crate' });
    expect(changeFilter({ filter: 'systems' }, 'all')).toEqual({
      project: 'agent-native',
    });
  });
  it('resets only when deliberately selecting a dimmed project', () => {
    expect(selectProject('products', 'mcp')).toEqual({ project: 'mcp' });
    expect(selectProject('systems', 'mcp')).toEqual({
      project: 'mcp',
      filter: 'systems',
    });
    expect(selectProject('systems', 'crate')).toEqual({ project: 'crate' });
  });
  it('connects Crate and its SDK in both directions with unfiltered links', () => {
    const related = projects.filter((project) => project.relatedProjectId);
    expect(
      related.map((project) => [project.id, project.relatedProjectId])
    ).toEqual([
      ['crate', 'discogs-sdk'],
      ['discogs-sdk', 'crate'],
    ]);
    for (const project of related) {
      expect(
        selectProject(
          project.kind === 'product' ? 'products' : 'systems',
          project.relatedProjectId!
        )
      ).toEqual({ project: project.relatedProjectId });
    }
  });
  it('steps within the filtered order without wrapping or adding boundary history', () => {
    const first = { filter: 'systems', project: 'agent-native' } as const;
    const last = { filter: 'systems', project: 'discogs-sdk' } as const;
    for (const key of ['ArrowLeft', 'k', 'Home', 'Tab'])
      expect(stepProject(first, key)).toBeUndefined();
    for (const key of ['ArrowRight', 'j', 'End'])
      expect(stepProject(last, key)).toBeUndefined();
    for (const key of ['j', 'ArrowRight'])
      expect(stepProject(first, key)).toEqual({
        filter: 'systems',
        project: 'operational-ai',
      });
    for (const key of ['k', 'ArrowLeft'])
      expect(stepProject(last, key)).toEqual({
        filter: 'systems',
        project: 'mcp',
      });
    expect(stepProject(first, 'End')).toEqual(last);
    expect(stepProject(last, 'Home')).toEqual(first);
    expect(stepProject({}, 'End')).toEqual({ project: 'discogs-sdk' });
  });
});
