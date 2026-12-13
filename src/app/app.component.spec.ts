import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { Router, RouterModule } from '@angular/router';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { routes } from './app-routing.module';
import { NavBarComponent } from './nav-bar/nav-bar.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { DataService } from './shared/services/data.service';
import { STUB_DATA_SERVICE } from './data/test-fixtures';
import { registerIcons } from './shared/icons';
import { provideHttpClient, withXhr } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture } from '@angular/core/testing';
import { TRAILING_SLASH_URLS } from './shared/trailing-slash-urls';

describe('AppComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot(routes), NavBarComponent, FooterComponent],
      declarations: [AppComponent],
      providers: [
        TRAILING_SLASH_URLS,
        { provide: DataService, useValue: STUB_DATA_SERVICE },
        // The policy pages fetch their Markdown over HttpClient.
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
      ],
    });
    registerIcons(
      TestBed.inject(MatIconRegistry),
      TestBed.inject(DomSanitizer),
    );
  });

  // Navigates and lets the page settle, answering the Markdown request a
  // policy page makes.
  async function visit(fixture: ComponentFixture<AppComponent>, url: string) {
    // The first render runs ngOnInit, which listens for navigations.
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    for (const request of TestBed.inject(HttpTestingController).match(
      () => true,
    )) {
      request.flush('## A section\n\nSee the [Projects](/projects/) page.\n');
    }
    fixture.detectChanges();
    await fixture.whenStable();
    // Runs the render hooks, where focus moves after a navigation.
    TestBed.tick();
  }

  it('writes every internal link on every page with a trailing slash, as Cloudflare Pages serves pages', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const host: HTMLElement = fixture.nativeElement;
    const pages = routes
      .filter((route) => route.path !== '**')
      .map((route) => `/${route.path}`);
    expect(pages.length).toBe(6);

    for (const page of pages) {
      await visit(fixture, page);
      const hrefs = Array.from(host.querySelectorAll('a[href^="/"]')).map((a) =>
        a.getAttribute('href')!,
      );
      expect(hrefs).withContext(page).toContain('/projects/');
      for (const href of hrefs) {
        expect(href.split(/[?#]/)[0])
          .withContext(`${page}: ${href}`)
          .toMatch(/\/$/);
      }
    }
  });

  it('leaves the query string out of the canonical link', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await visit(fixture, '/security?utm_source=github#out-of-scope');
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toBe('https://zeplinko.org/security/#out-of-scope');
  });

  it("points the skip link at this page's own main content", async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await visit(fixture, '/foundation');
    const skip: HTMLAnchorElement = fixture.nativeElement.querySelector(
      'a[href$="#main-content"]',
    );
    expect(skip.getAttribute('href')).toBe('/foundation/#main-content');
  });

  it('moves focus to the main content after navigating to another page, but not on a filter change', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const host: HTMLElement = fixture.nativeElement;
    await visit(fixture, '/');
    expect(document.activeElement?.id).not.toBe('main-content');

    await visit(fixture, '/projects');
    expect(document.activeElement?.id).toBe('main-content');

    const search = host.querySelector<HTMLInputElement>('#project-search')!;
    search.focus();
    await visit(fixture, '/projects?status=active');
    expect(document.activeElement).toBe(search);
  });

  it('renders the site header and footer around the page', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('app-nav-bar header')).toBeTruthy();
    expect(host.querySelector('main#main-content')).toBeTruthy();
    expect(host.querySelector('app-footer footer')).toBeTruthy();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('renders Home at the root with the home title', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');
    await fixture.whenStable();
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('app-home')).toBeTruthy();
    expect(document.title).toBe(
      'Zeplinko · Open-source projects built to last',
    );
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toBe('https://zeplinko.org/');
  });

  it('keeps one canonical URL for the filtered Projects directory', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/projects?status=incubating&q=json');
    await fixture.whenStable();

    expect(document.title).toBe('Projects · Zeplinko');
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toBe('https://zeplinko.org/projects/');
  });

  for (const [path, title, description] of [
    ['/security', 'Security · Zeplinko', 'How to report a vulnerability'],
    ['/code-of-conduct', 'Code of Conduct · Zeplinko', 'The Code of Conduct'],
    ['/privacy', 'Privacy · Zeplinko', 'no analytics, no cookies'],
  ]) {
    it(`gives ${path} its own title, description and canonical`, async () => {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();
      await TestBed.inject(Router).navigateByUrl(path);
      await fixture.whenStable();

      expect(document.title).toBe(title);
      expect(
        document
          .querySelector('meta[name="description"]')
          ?.getAttribute('content'),
      ).toContain(description);
      expect(
        document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
      ).toBe(`https://zeplinko.org${path}/`);
    });
  }

  it('still shows the 404 page below a policy page', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/security/anything');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-not-found h1')?.textContent,
    ).toContain('Page not found');
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute('content'),
    ).toBe('noindex');
  });

  it('renders unknown paths and recovers to Home without retaining noindex', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/missing/nested-page?source=test');
    await fixture.whenStable();
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    expect(router.url).toBe('/missing/nested-page?source=test');
    expect(host.querySelector('app-not-found h1')?.textContent).toContain(
      'Page not found',
    );
    expect(document.title).toBe('Page not found · Zeplinko');
    expect(
      document.querySelector('meta[name="robots"]')?.getAttribute('content'),
    ).toBe('noindex');

    host.querySelector<HTMLAnchorElement>('app-not-found a[href="/"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/');
    expect(host.querySelector('app-home')).toBeTruthy();
    expect(host.querySelector('app-not-found')).toBeNull();
    expect(document.querySelector('meta[name="robots"]')).toBeNull();
  });
});
