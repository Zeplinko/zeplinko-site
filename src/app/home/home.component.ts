import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DataService } from '../shared/services/data.service';
import { SeoService } from '../shared/services/seo.service';
import { Project } from '../data/interfaces';
import {
  homeProjects,
  latestReleases,
  projectHref,
} from '../shared/utils/projects';
import { LatestReleasesComponent } from './components/latest-releases/latest-releases.component';
import { ProjectCardComponent } from '../shared/components/project-card/project-card.component';
import { StatusBadgeComponent } from '../shared/components/status-badge/status-badge.component';

// Until the proposals repository exists, "Propose a project" explains the
// lifecycle on the Foundation page.
export const PROPOSE_LINK = { path: '/foundation', fragment: 'lifecycle' };
export const CONTRIBUTING_URL =
  'https://github.com/Zeplinko/.github/blob/main/CONTRIBUTING.md';

export const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Zeplinko',
  url: 'https://zeplinko.org/',
  sameAs: ['https://github.com/Zeplinko'],
};

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    LatestReleasesComponent,
    ProjectCardComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  readonly propose = PROPOSE_LINK;
  readonly contributingUrl = CONTRIBUTING_URL;
  readonly href = projectHref;

  private readonly projects;
  readonly releases;
  readonly gridProjects;

  constructor(
    data: DataService,
    private readonly seo: SeoService,
  ) {
    this.projects = toSignal(data.projects$, { initialValue: [] as Project[] });
    this.releases = computed(() => latestReleases(this.projects()));
    this.gridProjects = computed(() => homeProjects(this.projects()));
  }

  ngOnInit(): void {
    this.seo.setStructuredData(ORGANIZATION_JSON_LD);
  }
}
