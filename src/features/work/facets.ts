import { projects, type Project } from '@/data/portfolio';

export const workFilters = [
  { id: 'all', label: 'All', projects },
  {
    id: 'products',
    label: 'Sites & apps',
    projects: projects.filter((project) => project.kind === 'product'),
  },
  {
    id: 'systems',
    label: 'Systems',
    projects: projects.filter((project) => project.kind === 'system'),
  },
] as const;

export type WorkFilter = (typeof workFilters)[number]['id'];

export function filterProjects(filter: WorkFilter = 'all'): readonly Project[] {
  return workFilters.find(({ id }) => id === filter)?.projects ?? projects;
}
