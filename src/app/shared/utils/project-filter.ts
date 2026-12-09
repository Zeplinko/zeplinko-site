import { Project, ProjectStatus } from '../../data/interfaces';
import { byStatusThenName } from './projects';

// Search and status filtering for the Projects directory. Pure functions, so
// the component only wires them to the URL.

export type StatusFilter = ProjectStatus | 'all';

export const STATUS_FILTERS: StatusFilter[] = [
  'all',
  'active',
  'incubating',
  'attic',
];

/** Reads the `status` query parameter; anything unknown means all. */
export function parseStatus(value: string | null): StatusFilter {
  return STATUS_FILTERS.includes(value as StatusFilter)
    ? (value as StatusFilter)
    : 'all';
}

/**
 * Case-insensitive match on the fields the directory shows: name, tagline and
 * Maven coordinates (`groupId:artifactId`). An empty query matches everything.
 */
export function matchesQuery(project: Project, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const coordinates = project.maven
    ? `${project.maven.groupId}:${project.maven.artifactId}`
    : '';
  return [project.name, project.tagline, coordinates].some((field) =>
    field.toLowerCase().includes(q),
  );
}

/** Projects with the given status that match the query, by status then name. */
export function filterProjects(
  projects: Project[],
  status: StatusFilter,
  query: string,
): Project[] {
  return projects
    .filter(
      (p) =>
        (status === 'all' || p.status === status) && matchesQuery(p, query),
    )
    .sort(byStatusThenName);
}

/** How many projects each status button would show for the current query. */
export function countByStatus(
  projects: Project[],
  query: string,
): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    all: 0,
    active: 0,
    incubating: 0,
    attic: 0,
  };
  for (const p of projects) {
    if (!matchesQuery(p, query)) continue;
    counts.all++;
    counts[p.status]++;
  }
  return counts;
}
