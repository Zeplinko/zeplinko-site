import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Project } from '../../../data/interfaces';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { projectHref } from '../../utils/projects';

// A project on the Home grid. Incubating projects get a dashed border on the
// paper background; a Website link appears only once the project's site is live.
@Component({
  selector: 'app-project-card',
  imports: [StatusBadgeComponent],
  templateUrl: './project-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex' },
})
export class ProjectCardComponent {
  @Input({ required: true }) project!: Project;

  readonly href = projectHref;
}
