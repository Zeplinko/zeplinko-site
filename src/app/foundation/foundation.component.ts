import { ChangeDetectionStrategy, Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { DataService } from '../shared/services/data.service';
import { ProjectStatus, Steward } from '../data/interfaces';
import { StatusBadgeComponent } from '../shared/components/status-badge/status-badge.component';
import { PROPOSAL_FORM_URL } from '../shared/links';

export interface TocEntry {
  id: string;
  label: string;
}

// Section ids are linked from the footer and Home (e.g. /foundation#lifecycle),
// so keep them stable.
export const TOC: TocEntry[] = [
  { id: 'roles', label: 'Who does what' },
  { id: 'lifecycle', label: 'Project lifecycle' },
  { id: 'releases', label: 'Releases' },
  { id: 'sites', label: 'Project websites' },
  { id: 'security', label: 'Security' },
  { id: 'conduct', label: 'Code of Conduct' },
  { id: 'marks', label: 'Name and trademarks' },
];

export interface LifecycleStage {
  name: string;
  status?: ProjectStatus; // shown as a badge; Proposal has no status
  enter: string;
  gets: string;
}

// The numbers here (review days, months before the Attic) are governance
// rules: change them together with the Foundation page and the policies.
export const LIFECYCLE: LifecycleStage[] = [
  {
    name: 'Proposal',
    enter: 'A proposal naming the scope, license and at least one maintainer',
    gets: 'A steward review within 14 days',
  },
  {
    name: 'Incubating',
    status: 'incubating',
    enter:
      'Accepted proposal, an OSI-approved open-source license, code moved to github.com/Zeplinko',
    gets: 'Repository, CI templates, beta releases under the Zeplinko name, a subdomain',
  },
  {
    name: 'Active',
    status: 'active',
    enter:
      "A release in its language's package registry, documentation (a README or a docs site), at least one maintainer with a steward as backup, a SECURITY.md",
    gets: 'Stable releases and a listing as Active',
  },
  {
    name: 'Attic',
    status: 'attic',
    enter: 'No maintainer activity for 12 months, or the team asks',
    gets: 'An archived repository, and a notice pointing to alternatives',
  },
];

export const SITE_CHECKLIST: string[] = [
  'The “A Zeplinko project” bar, linking to zeplinko.org',
  'How to install it and the latest version on the homepage',
  'Links to the API reference, source and release notes',
  'Footer links: License, Security, Code of Conduct, Privacy',
  'An Incubating badge while the project is incubating',
  'The project name written as “Zeplinko <Name>” on first use',
];

/** A steward handle still waiting to be filled in: a bracketed placeholder. */
export function isPlaceholderHandle(handle: string): boolean {
  return handle.startsWith('[');
}

@Component({
  selector: 'app-foundation',
  imports: [RouterLink, MatIcon, StatusBadgeComponent],
  templateUrl: './foundation.component.html',
  styleUrl: './foundation.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FoundationComponent {
  readonly toc = TOC;
  readonly lifecycle = LIFECYCLE;
  readonly checklist = SITE_CHECKLIST;
  readonly proposalFormUrl = PROPOSAL_FORM_URL;
  readonly isPlaceholderHandle = isPlaceholderHandle;
  readonly stewards;

  constructor(data: DataService) {
    this.stewards = toSignal(data.stewards$, {
      initialValue: [] as Steward[],
    });
  }
}
