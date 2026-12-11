import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { HomeComponent, ORGANIZATION_JSON_LD } from './home.component';
import { DataService } from '../shared/services/data.service';
import { SeoService } from '../shared/services/seo.service';
import { STUB_DATA_SERVICE } from '../data/test-fixtures';

describe('HomeComponent', () => {
  let fixture: ComponentFixture<HomeComponent>;
  let host: HTMLElement;
  let seo: jasmine.SpyObj<SeoService>;

  beforeEach(async () => {
    seo = jasmine.createSpyObj<SeoService>('SeoService', ['setStructuredData']);
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        { provide: DataService, useValue: STUB_DATA_SERVICE },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    host = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('sets the Organization JSON-LD', () => {
    expect(seo.setStructuredData).toHaveBeenCalledWith(ORGANIZATION_JSON_LD);
  });

  it('shows the newest releases, leaving out Attic projects', () => {
    const names = Array.from(
      host.querySelectorAll('app-latest-releases li a'),
    ).map((a) => a.firstChild?.textContent?.trim());
    // Beta 2026-08-15 and Alpha 2026-06-01; Delta (attic, 2024-03-10) is left
    // out, and Gamma has no release.
    expect(names).toEqual(['Beta Lib', 'Alpha Lib']);
  });

  it('hides Attic projects from the grid and the phone list', () => {
    const cards = Array.from(host.querySelectorAll('app-project-card h3')).map(
      (h) => h.textContent?.trim(),
    );
    expect(cards).toEqual(['Beta Lib', 'Alpha Lib', 'Gamma Lib']);
    expect(host.querySelector('ul.sm\\:hidden')?.textContent).not.toContain(
      'Delta Lib',
    );
  });

  it('ends the grid with the "Your project here" card', () => {
    expect(host.textContent).toContain('Your project here');
  });

  it('has the Get involved section', () => {
    const involved = host.querySelector('#involved');
    expect(involved).toBeTruthy();
    expect(involved?.querySelector('h2')?.textContent?.trim()).toBe(
      'Get involved',
    );
  });

  it('sends "Propose a project" to the lifecycle section for now', () => {
    const propose = Array.from(host.querySelectorAll('a')).find((a) =>
      a.textContent?.trim().startsWith('Propose a project'),
    );
    expect(propose?.getAttribute('href')).toBe('/foundation#lifecycle');
  });
});
