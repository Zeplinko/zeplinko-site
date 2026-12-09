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
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('AppComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot(routes), NavBarComponent, FooterComponent],
      declarations: [AppComponent],
      providers: [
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
      'Zeplinko · Open-source libraries built to last',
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
