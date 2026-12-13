import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ProjectsComponent, SEARCH_DEBOUNCE_MS } from './projects.component';
import { of } from 'rxjs';

import { DataService } from '../shared/services/data.service';
import { PROJECT_FIXTURES, STUB_DATA_SERVICE } from '../data/test-fixtures';

describe('ProjectsComponent', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'projects', component: ProjectsComponent }]),
        { provide: DataService, useValue: STUB_DATA_SERVICE },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  const host = () => harness.routeNativeElement as HTMLElement;
  // The table and the phone list render the same rows; read the table.
  const rowNames = () =>
    Array.from(host().querySelectorAll('tbody tr td:first-child a')).map((a) =>
      a.textContent?.trim(),
    );
  const filterButton = (label: string) =>
    Array.from(
      host().querySelectorAll<HTMLButtonElement>('[role="group"] button'),
    ).find((b) => b.textContent?.trim().startsWith(label))!;
  const liveRegion = () =>
    host().querySelector('[aria-live="polite"]')?.textContent?.trim();

  it('shows every project when there are no parameters', async () => {
    await harness.navigateByUrl('/projects', ProjectsComponent);
    expect(rowNames()).toEqual([
      'Alpha Lib',
      'Beta Lib',
      'Gamma Lib',
      'Delta Lib',
    ]);
    expect(filterButton('All').getAttribute('aria-pressed')).toBe('true');
    expect(filterButton('Active').getAttribute('aria-pressed')).toBe('false');
    expect(liveRegion()).toBe('4 projects');
  });

  it('reads the status and query from the URL on load', async () => {
    await harness.navigateByUrl('/projects?status=active&q=beta');
    expect(rowNames()).toEqual(['Beta Lib']);
    expect(filterButton('Active').getAttribute('aria-pressed')).toBe('true');
    expect(
      host().querySelector<HTMLInputElement>('#project-search')?.value,
    ).toBe('beta');
    expect(liveRegion()).toBe('1 project');
  });

  it('shows the counts for the current query on the buttons', async () => {
    await harness.navigateByUrl('/projects?q=org.zeplinko');
    expect(filterButton('All').textContent).toContain('2');
    expect(filterButton('Incubating').textContent).toContain('0');
  });

  it('writes the chosen status to the URL, replacing the history entry', async () => {
    await harness.navigateByUrl('/projects');
    const navigate = spyOn(router, 'navigate').and.callThrough();

    filterButton('Incubating').click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/projects?status=incubating');
    // scroll: 'manual' keeps the page where it is instead of jumping to the top.
    expect(navigate.calls.mostRecent().args[1]).toEqual(
      jasmine.objectContaining({ replaceUrl: true, scroll: 'manual' }),
    );
    expect(rowNames()).toEqual(['Gamma Lib']);

    filterButton('All').click();
    await harness.fixture.whenStable();
    expect(router.url).toBe('/projects');
  });

  it('filters as you type and writes q to the URL after the debounce', fakeAsync(() => {
    harness.navigateByUrl('/projects');
    tick();
    harness.detectChanges();

    const input = host().querySelector<HTMLInputElement>('#project-search')!;
    input.value = 'gamma';
    input.dispatchEvent(new Event('input'));
    harness.detectChanges();

    expect(rowNames()).toEqual(['Gamma Lib']);
    expect(router.url).toBe('/projects');

    tick(SEARCH_DEBOUNCE_MS);
    harness.detectChanges();
    expect(router.url).toBe('/projects?q=gamma');
  }));

  it('keeps a space typed at the end of the search', fakeAsync(() => {
    harness.navigateByUrl('/projects');
    tick();
    harness.detectChanges();

    const input = host().querySelector<HTMLInputElement>('#project-search')!;
    input.value = 'commons ';
    input.dispatchEvent(new Event('input'));
    tick(SEARCH_DEBOUNCE_MS);
    harness.detectChanges();

    expect(router.url).toBe('/projects?q=commons');
    expect(input.value).toBe('commons ');
  }));

  it('writes the search again after the URL dropped it', fakeAsync(() => {
    harness.navigateByUrl('/projects?q=gamma');
    tick();
    harness.detectChanges();
    // The header's Projects link reuses this page and clears the search.
    harness.navigateByUrl('/projects');
    tick();
    harness.detectChanges();

    const input = host().querySelector<HTMLInputElement>('#project-search')!;
    input.value = 'gamma';
    input.dispatchEvent(new Event('input'));
    tick(SEARCH_DEBOUNCE_MS);
    harness.detectChanges();

    expect(router.url).toBe('/projects?q=gamma');
  }));

  it('suggests another search when a status has projects but none match', async () => {
    await harness.navigateByUrl(
      '/projects?status=incubating&q=nothing-matches',
    );
    expect(host().textContent).toContain('No projects match');
    expect(host().textContent).toContain('Try a different search or status.');
    expect(host().textContent).not.toContain('No projects are incubating');
    expect(host().querySelector('table')).toBeNull();
  });

  it('suggests another search for any other empty result', async () => {
    await harness.navigateByUrl('/projects?q=nothing-matches');
    expect(host().textContent).toContain('Try a different search or status.');
    expect(liveRegion()).toBe('0 projects');
  });

  describe('with no incubating or Attic projects', () => {
    beforeEach(async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideRouter([{ path: 'projects', component: ProjectsComponent }]),
          {
            provide: DataService,
            useValue: {
              ...STUB_DATA_SERVICE,
              projects$: of(
                PROJECT_FIXTURES.filter((p) => p.status === 'active'),
              ),
            },
          },
        ],
      });
      harness = await RouterTestingHarness.create();
    });

    it('explains an empty Attic', async () => {
      await harness.navigateByUrl('/projects?status=attic');
      expect(host().textContent).toContain('No projects are in the Attic.');
      expect(host().querySelector('table')).toBeNull();
    });

    it('explains an empty Incubating status, even during a search', async () => {
      await harness.navigateByUrl('/projects?status=incubating&q=json');
      expect(host().textContent).toContain(
        'No projects are incubating right now.',
      );
    });
  });

  it('treats an unknown status as all', async () => {
    await harness.navigateByUrl('/projects?status=retired');
    expect(rowNames().length).toBe(4);
    expect(filterButton('All').getAttribute('aria-pressed')).toBe('true');
  });
});
