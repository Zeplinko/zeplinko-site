import { TestBed } from '@angular/core/testing';

import { StatusBadgeComponent } from './status-badge.component';
import { ProjectStatus } from '../../../data/interfaces';

describe('StatusBadgeComponent', () => {
  const render = (status: ProjectStatus) => {
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('span') as HTMLSpanElement;
  };

  const cases: [ProjectStatus, string, string, string][] = [
    ['active', 'Active', 'bg-status-active-bg', 'text-status-active-fg'],
    [
      'incubating',
      'Incubating',
      'bg-status-incubating-bg',
      'text-status-incubating-fg',
    ],
    ['attic', 'Attic', 'bg-status-attic-bg', 'text-status-attic-fg'],
  ];

  for (const [status, label, bg, fg] of cases) {
    it(`renders "${label}" in the ${status} colours`, () => {
      const badge = render(status);
      expect(badge.textContent?.trim()).toBe(label);
      expect(badge.classList).toContain(bg);
      expect(badge.classList).toContain(fg);
      expect(badge.classList).toContain('rounded-full');
    });
  }
});
