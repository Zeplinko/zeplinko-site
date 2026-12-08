import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ProjectStatus } from '../../../data/interfaces';

const LABELS: Record<ProjectStatus, string> = {
  active: 'Active',
  incubating: 'Incubating',
  attic: 'Attic',
};

// Full class strings so Tailwind can find them when scanning this file.
const COLOURS: Record<ProjectStatus, string> = {
  active: 'bg-status-active-bg text-status-active-fg',
  incubating: 'bg-status-incubating-bg text-status-incubating-fg',
  attic: 'bg-status-attic-bg text-status-attic-fg',
};

@Component({
  selector: 'app-status-badge',
  template: `<span
    class="inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none"
    [class]="colours"
    >{{ label }}</span
  >`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: ProjectStatus;

  get label(): string {
    return LABELS[this.status];
  }

  get colours(): string {
    return COLOURS[this.status];
  }
}
