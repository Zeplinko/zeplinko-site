import { TestBed } from '@angular/core/testing';

import { LatestReleasesComponent } from './latest-releases.component';
import { PROJECT_FIXTURES } from '../../../data/test-fixtures';

describe('LatestReleasesComponent', () => {
  it('lists each release with version, month, package and registry', () => {
    const fixture = TestBed.createComponent(LatestReleasesComponent);
    fixture.componentRef.setInput('projects', [
      PROJECT_FIXTURES[1],
      PROJECT_FIXTURES[0],
    ]);
    fixture.detectChanges();
    const rows = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('li'),
    );

    expect(rows.length).toBe(2);
    expect(rows[0].querySelector('a')?.textContent).toContain('Beta Lib');
    expect(rows[0].querySelector('a')?.textContent).toContain('1.4.0');
    expect(rows[0].textContent).toContain('Aug 2026');
    expect(rows[0].querySelector('code')?.textContent?.trim()).toBe(
      'org.zeplinko:beta-lib',
    );
    expect(rows[0].querySelector('p')?.textContent).toContain(
      'on Maven Central',
    );
    expect(rows[1].querySelector('a')?.getAttribute('href')).toBe(
      'https://alpha-lib.zeplinko.org',
    );
  });
});
