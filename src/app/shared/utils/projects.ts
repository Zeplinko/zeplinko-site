import { Project, ProjectStatus } from '../../data/interfaces';

// Lists derived from projects.json. Nothing here is stored in the data.

const STATUS_RANK: Record<ProjectStatus, number> = {
  active: 0,
  incubating: 1,
  attic: 2,
};

/** Orders projects by status (Active, Incubating, Attic), then `order`, then name. */
export function byStatusThenOrder(a: Project, b: Project): number {
  return (
    STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
    a.order - b.order ||
    a.name.localeCompare(b.name)
  );
}

/** Orders projects by status, then alphabetically: the Projects directory. */
export function byStatusThenName(a: Project, b: Project): number {
  return (
    STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
    a.name.localeCompare(b.name)
  );
}

/**
 * Projects with a release, newest first (ties by name), at most `limit`.
 * Attic projects are left out, as on the Home grid: their releases aren't
 * ones to promote.
 */
export function latestReleases(projects: Project[], limit = 3): Project[] {
  return projects
    .filter((p) => p.latestRelease !== undefined && p.status !== 'attic')
    .sort(
      (a, b) =>
        b.latestRelease!.date.localeCompare(a.latestRelease!.date) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}

/** The Home grid: Active, then Incubating, each by `order`. Attic is left out. */
export function homeProjects(projects: Project[]): Project[] {
  return projects.filter((p) => p.status !== 'attic').sort(byStatusThenOrder);
}

/** Where a project's name links: its website once live, else its repository. */
export function projectHref(project: Project): string {
  return project.websiteUrl ?? project.repoUrl;
}
