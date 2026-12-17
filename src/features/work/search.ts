import type { ProjectId } from '@/data/portfolio';
import { filterProjects, workFilters, type WorkFilter } from './facets';

export type WorkSearch = { filter?: WorkFilter; project?: ProjectId };

// Filter changes and pasted URLs both prefer a valid selection in the requested set.
export function validateWorkSearch(raw: Record<string, unknown>): WorkSearch {
  const filter = workFilters.find(({ id }) => id === raw.filter)?.id;
  const project = filterProjects(filter).find(
    ({ id }) => id === raw.project
  )?.id;
  return {
    filter: filter === 'all' ? undefined : filter,
    project,
  };
}

export function workSelection(search: WorkSearch) {
  const filter = search.filter ?? 'all';
  const visible = filterProjects(filter);
  const index = Math.max(
    0,
    visible.findIndex(({ id }) => id === search.project)
  );
  return { filter, visible, index, project: visible[index] };
}

export function changeFilter(
  search: WorkSearch,
  filter: WorkFilter
): WorkSearch {
  const { project } = workSelection(search);
  const matches = filterProjects(filter);
  return {
    filter: filter === 'all' ? undefined : filter,
    project: matches.includes(project) ? project.id : matches[0].id,
  };
}

// A deliberate click on an out-of-filter row takes precedence over the filter.
export function selectProject(
  filter: WorkFilter,
  project: ProjectId
): WorkSearch {
  return filter !== 'all' &&
    filterProjects(filter).some(({ id }) => id === project)
    ? { filter, project }
    : { project };
}

export function stepProject(
  search: WorkSearch,
  key: string
): WorkSearch | undefined {
  const { index, visible, filter } = workSelection(search);
  let next: number;
  switch (key) {
    case 'j':
    case 'ArrowRight':
      next = index + 1;
      break;
    case 'k':
    case 'ArrowLeft':
      next = index - 1;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = visible.length - 1;
      break;
    default:
      return;
  }
  if (next !== index && visible[next])
    return selectProject(filter, visible[next].id);
}
