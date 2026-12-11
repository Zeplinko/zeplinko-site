import { of } from 'rxjs';

import { Project, Steward } from './interfaces';
import { DataService } from '../shared/services/data.service';

// Covers every status, a project with no release, a project outside Java
// (Delta, on npm), and two projects whose `order` differs from their array
// position.
export const PROJECT_FIXTURES: Project[] = [
  {
    id: 'alpha-lib',
    name: 'Alpha Lib',
    summary: 'Alpha summary. It has two sentences.',
    tagline: 'Alpha tagline.',
    status: 'active',
    language: 'Java',
    repoUrl: 'https://github.com/Zeplinko/alpha-lib',
    websiteUrl: 'https://alpha-lib.zeplinko.org',
    package: { registry: 'Maven Central', name: 'org.zeplinko:alpha-lib' },
    latestRelease: { version: '2.0.0', date: '2026-06-01' },
    order: 2,
  },
  {
    id: 'beta-lib',
    name: 'Beta Lib',
    summary: 'Beta summary.',
    tagline: 'Beta tagline.',
    status: 'active',
    language: 'Java',
    repoUrl: 'https://github.com/Zeplinko/beta-lib',
    package: { registry: 'Maven Central', name: 'org.zeplinko:beta-lib' },
    latestRelease: { version: '1.4.0', date: '2026-08-15' },
    order: 1,
  },
  {
    id: 'gamma-lib',
    name: 'Gamma Lib',
    summary: 'Gamma summary.',
    tagline: 'Gamma tagline.',
    status: 'incubating',
    language: 'Java',
    repoUrl: 'https://github.com/Zeplinko/gamma-lib',
    order: 1,
  },
  {
    id: 'delta-lib',
    name: 'Delta Lib',
    summary: 'Delta summary.',
    tagline: 'Delta tagline.',
    status: 'attic',
    language: 'TypeScript',
    repoUrl: 'https://github.com/Zeplinko/delta-lib',
    package: { registry: 'npm', name: '@zeplinko/delta-lib' },
    latestRelease: { version: '0.9.0', date: '2024-03-10' },
    order: 1,
  },
];

export const STEWARD_FIXTURES: Steward[] = [
  { name: 'Ada Steward', github: 'ada-steward' },
  { name: 'Grace Steward', github: 'grace-steward' },
];

export const STUB_DATA_SERVICE: Partial<DataService> = {
  projects$: of(PROJECT_FIXTURES),
  stewards$: of(STEWARD_FIXTURES),
  projectById: (id: string) =>
    of(PROJECT_FIXTURES.find((p) => p.id === id) ?? null),
};
