import { PROJECT_FIXTURES } from '../../data/test-fixtures';
import {
  countByStatus,
  filterProjects,
  matchesQuery,
  parseStatus,
} from './project-filter';

describe('project filter', () => {
  const ids = (status: Parameters<typeof filterProjects>[1], q = '') =>
    filterProjects(PROJECT_FIXTURES, status, q).map((p) => p.id);

  describe('parseStatus', () => {
    it('accepts the four filters and falls back to all', () => {
      expect(parseStatus('active')).toBe('active');
      expect(parseStatus('incubating')).toBe('incubating');
      expect(parseStatus('attic')).toBe('attic');
      expect(parseStatus('all')).toBe('all');
      expect(parseStatus(null)).toBe('all');
      expect(parseStatus('ACTIVE')).toBe('all');
      expect(parseStatus('retired')).toBe('all');
    });
  });

  describe('filterProjects', () => {
    it('returns every project for all, by status then name', () => {
      expect(ids('all')).toEqual([
        'alpha-lib',
        'beta-lib',
        'gamma-lib',
        'delta-lib',
      ]);
    });

    it('keeps only the chosen status', () => {
      expect(ids('active')).toEqual(['alpha-lib', 'beta-lib']);
      expect(ids('incubating')).toEqual(['gamma-lib']);
      expect(ids('attic')).toEqual(['delta-lib']);
    });

    it('combines status and query', () => {
      expect(ids('active', 'beta')).toEqual(['beta-lib']);
      expect(ids('incubating', 'beta')).toEqual([]);
    });
  });

  describe('matchesQuery', () => {
    const [alpha, , gamma, delta] = PROJECT_FIXTURES;

    it('matches the name, tagline and package, case-insensitively', () => {
      expect(matchesQuery(alpha, 'ALPHA lib')).toBeTrue();
      expect(matchesQuery(alpha, 'alpha tagline')).toBeTrue();
      expect(matchesQuery(alpha, 'org.zeplinko:alpha')).toBeTrue();
    });

    it('matches the registry, for packages in any language', () => {
      expect(matchesQuery(alpha, 'maven central')).toBeTrue();
      expect(matchesQuery(delta, 'npm')).toBeTrue();
      expect(matchesQuery(delta, '@zeplinko/delta')).toBeTrue();
      expect(matchesQuery(alpha, 'npm')).toBeFalse();
    });

    it('does not match the summary, which the directory does not show', () => {
      expect(matchesQuery(alpha, 'two sentences')).toBeFalse();
    });

    it('ignores surrounding spaces and treats an empty query as a match', () => {
      expect(matchesQuery(alpha, '  alpha  ')).toBeTrue();
      expect(matchesQuery(gamma, '')).toBeTrue();
      expect(matchesQuery(gamma, '   ')).toBeTrue();
    });

    it('handles projects without a package', () => {
      expect(matchesQuery(gamma, 'org.zeplinko')).toBeFalse();
      expect(matchesQuery(gamma, 'gamma')).toBeTrue();
    });
  });

  describe('countByStatus', () => {
    it('counts every status without a query', () => {
      expect(countByStatus(PROJECT_FIXTURES, '')).toEqual({
        all: 4,
        active: 2,
        incubating: 1,
        attic: 1,
      });
    });

    it('counts only what the query matches', () => {
      expect(countByStatus(PROJECT_FIXTURES, 'org.zeplinko')).toEqual({
        all: 2,
        active: 2,
        incubating: 0,
        attic: 0,
      });
    });
  });
});
