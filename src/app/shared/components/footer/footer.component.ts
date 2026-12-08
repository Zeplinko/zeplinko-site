import { ChangeDetectionStrategy, Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { LogoComponent } from '../logo/logo.component';
import { DataService } from '../../services/data.service';
import { Project } from '../../../data/interfaces';

export const LICENSE_URL = 'https://www.apache.org/licenses/LICENSE-2.0';

/** The first three Active projects by display order. */
export function footerProjects(projects: Project[]): Project[] {
  return projects
    .filter((p) => p.status === 'active')
    .sort((a, b) => a.order - b.order)
    .slice(0, 3);
}

@Component({
  selector: 'app-footer',
  imports: [RouterLink, LogoComponent],
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  readonly licenseUrl = LICENSE_URL;
  // The build year in prerendered HTML; the client keeps it after hydration.
  readonly year = new Date().getFullYear();
  readonly projects;

  constructor(data: DataService) {
    this.projects = toSignal(data.projects$.pipe(map(footerProjects)), {
      initialValue: [] as Project[],
    });
  }
}
