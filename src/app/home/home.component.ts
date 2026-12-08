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
import { CONTRIBUTING_URL, PROPOSE_LINK } from '../shared/links';

export const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Zeplinko',
  url: 'https://zeplinko.org/',
  logo: 'https://zeplinko.org/assets/brand/logo.png',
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
