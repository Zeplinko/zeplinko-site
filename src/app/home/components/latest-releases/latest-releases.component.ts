import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Project } from '../../../data/interfaces';
import { projectHref } from '../../../shared/utils/projects';

// The "Latest releases" box in the Home hero. Expects projects that have a
// latestRelease, already sorted and capped (see latestReleases()).
@Component({
  selector: 'app-latest-releases',
  imports: [DatePipe],
  templateUrl: './latest-releases.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LatestReleasesComponent {
  @Input({ required: true }) projects: Project[] = [];

  readonly href = projectHref;
}
