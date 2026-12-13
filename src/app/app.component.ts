import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  ChangeDetectionStrategy,
  ViewChild,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { DOCUMENT, LocationStrategy } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { SeoService } from './shared/services/seo.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class AppComponent implements OnInit {
  @ViewChild('mainContent') private mainContent?: ElementRef<HTMLElement>;

  // The skip link names this page's own URL. A bare "#main-content" resolves
  // against <base href="/">, so before the app loads it would open the home
  // page instead of jumping within this one.
  readonly skipHref = signal('/#main-content');

  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly locationStrategy = inject(LocationStrategy);
  private previousPath: string | null = null;

  constructor(
    private readonly router: Router,
    private readonly activatedRoute: ActivatedRoute,
    private readonly seo: SeoService,
    private readonly destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((e) => {
        this.applyRouteSeo();
        const path = e.urlAfterRedirects.split(/[?#]/)[0];
        this.skipHref.set(
          this.locationStrategy.prepareExternalUrl(path) + '#main-content',
        );
        this.moveFocus(e.urlAfterRedirects, path);
      });
  }

  /**
   * After a navigation to another page, moves focus to the new page's main
   * content (or to the section a #fragment names), so keyboard and screen
   * reader users start there instead of on the link they used. Leaves focus
   * alone on the first load and when only the query changes on the same page
   * (the Projects filters and search).
   */
  private moveFocus(url: string, path: string): void {
    const firstLoad = this.previousPath === null;
    const samePage = path === this.previousPath;
    this.previousPath = path;
    const fragment = this.router.parseUrl(url).fragment;
    if (firstLoad || (samePage && !fragment)) return;

    afterNextRender(
      () => {
        const target =
          (fragment && this.document.getElementById(fragment)) ||
          this.mainContent?.nativeElement;
        if (!target) return;
        if (!target.hasAttribute('tabindex')) {
          target.setAttribute('tabindex', '-1');
        }
        target.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private applyRouteSeo(): void {
    let route = this.activatedRoute;
    while (route.firstChild) route = route.firstChild;

    const data = route.snapshot.data;
    if (!data['title']) {
      // Dynamic route: the component handles its own SEO
      return;
    }

    // The canonical link and og:url never carry a query string: filtered views
    // (/projects?status=active) and links with tracking parameters
    // (?utm_source=...) all point at the page itself. A #fragment is kept.
    const hashAt = this.router.url.indexOf('#');
    const fragment = hashAt >= 0 ? this.router.url.slice(hashAt) : '';
    const beforeHash =
      hashAt >= 0 ? this.router.url.slice(0, hashAt) : this.router.url;
    const url = beforeHash.split('?')[0] + fragment;

    this.seo.setMeta({
      title: data['title'],
      description: data['description'] ?? '',
      url,
      noindex: data['noindex'] === true,
    });

    // Only the home route carries structured data
    const path = route.snapshot.routeConfig?.path;
    if (path !== '') {
      this.seo.setStructuredData(null);
    }
  }
}
