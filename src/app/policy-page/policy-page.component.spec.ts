import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { PolicyPageComponent, PolicyRouteData } from './policy-page.component';

describe('PolicyPageComponent', () => {
  const data: PolicyRouteData = {
    title: 'Security',
    heading: 'Security policy',
    description: 'd',
    source: '/assets/policies/security.md',
    updated: '2026-12-08',
  };

  let harness: RouterTestingHarness;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'security', component: PolicyPageComponent, data },
        ]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
      ],
    });
    harness = await RouterTestingHarness.create();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it("renders the route's heading and its Markdown source", async () => {
    await harness.navigateByUrl('/security', PolicyPageComponent);

    const req = httpMock.expectOne('/assets/policies/security.md');
    req.flush('## Report a vulnerability\n\nUse **private** reporting.');
    await harness.fixture.whenStable();
    harness.detectChanges();

    const host = harness.routeNativeElement as HTMLElement;
    expect(host.querySelector('h1')?.textContent?.trim()).toBe(
      'Security policy',
    );
    expect(host.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-12-08',
    );
    const body = host.querySelector('markdown.markdown-body')!;
    expect(body.querySelector('h2')?.textContent).toBe(
      'Report a vulnerability',
    );
    expect(body.querySelector('strong')?.textContent).toBe('private');
  });
});
