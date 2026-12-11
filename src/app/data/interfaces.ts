// Content types, loaded from src/assets/data. scripts/validate-content.js
// checks the JSON files against these shapes at build time.

export type ProjectStatus = 'active' | 'incubating' | 'attic';

// Where a project's releases are published, in any language's registry.
export interface PackageRef {
  registry: string; // 'Maven Central', 'npm', 'PyPI'
  name: string; // as that registry writes it: 'org.zeplinko:commons-lang-ext'
}

export interface ProjectRelease {
  version: string; // '1.3.2'
  date: string; // ISO date, '2026-09-27'
}

export interface Project {
  id: string; // kebab-case, also the subdomain: commons-lang-ext.zeplinko.org
  name: string; // 'Commons Lang Ext'
  summary: string; // 1–2 sentences, Home cards
  tagline: string; // one line, directory and phone lists
  status: ProjectStatus;
  language: string; // 'Java', 'TypeScript'
  repoUrl: string;
  websiteUrl?: string; // set only once the site is live, so no dead links
  package?: PackageRef;
  latestRelease?: ProjectRelease;
  order: number; // display order within a status
}

export interface Steward {
  name: string;
  github: string; // handle, without @
}
