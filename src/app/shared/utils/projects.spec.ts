import { Project } from '../../data/interfaces';
import { PROJECT_FIXTURES } from '../../data/test-fixtures';
import {
  byStatusThenOrder,
  homeProjects,
  latestReleases,
  projectHref,
} from './projects';

describe('project list helpers', () => {
  const released = (id: string, date: string): Project => ({
    ...PROJECT_FIXTURES[0],
    id,
    name: id,
    latestRelease: { version: '1.0.0', date },
  });

  describe('latestReleases', () => {
    it('sorts by release date, newest first, and caps at three', () => {
      const result = latestReleases([
        released('old', '2024-01-01'),
        released('newest', '2026-09-27'),
        released('mid', '2025-11-05'),
        PROJECT_FIXTURES[2], // no release
        released('newer', '2025-11-10'),
      ]);
      expect(result.map((p) => p.id)).toEqual(['newest', 'newer', 'mid']);
    });

    it('leaves out projects without a release, and Attic projects', () => {
      const ids = latestReleases(PROJECT_FIXTURES, 10).map((p) => p.id);
      expect(ids).not.toContain('gamma-lib');
      expect(ids).not.toContain('delta-lib');
      expect(ids.length).toBe(2);
    });

    it('breaks date ties by name', () => {
      const result = latestReleases([
        released('b', '2026-01-01'),
        released('a', '2026-01-01'),
      ]);
      expect(result.map((p) => p.id)).toEqual(['a', 'b']);
    });
  });

  describe('homeProjects', () => {
    it('shows Active, then Incubating, each by order, and hides Attic', () => {
      expect(homeProjects(PROJECT_FIXTURES).map((p) => p.id)).toEqual([
        'beta-lib', // active, order 1
        'alpha-lib', // active, order 2
        'gamma-lib', // incubating
      ]);
    });

    it('does not reorder the input array', () => {
      const input = [...PROJECT_FIXTURES];
      homeProjects(input);
      expect(input).toEqual(PROJECT_FIXTURES);
    });
  });

  describe('byStatusThenOrder', () => {
    it('ranks Attic last', () => {
      const sorted = [...PROJECT_FIXTURES].sort(byStatusThenOrder);
      expect(sorted.at(-1)?.status).toBe('attic');
    });
  });

  describe('projectHref', () => {
    it('prefers the website, then the repository', () => {
      expect(projectHref(PROJECT_FIXTURES[0])).toBe(
        'https://alpha-lib.zeplinko.org',
      );
      expect(projectHref(PROJECT_FIXTURES[1])).toBe(
        'https://github.com/Zeplinko/beta-lib',
      );
    });
  });
});
