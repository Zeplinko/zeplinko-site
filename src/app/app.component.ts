import {
  Component,
  DestroyRef,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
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
      .subscribe(() => this.applyRouteSeo());
  }

  private applyRouteSeo(): void {
    let route = this.activatedRoute;
    while (route.firstChild) route = route.firstChild;

    const data = route.snapshot.data;
    if (!data['title']) {
      // Dynamic route: the component handles its own SEO
      return;
    }

    // Filter pages (e.g. /projects?status=active) share one canonical URL.
    const url =
      data['canonicalIgnoresQuery'] === true
        ? this.router.url.split(/[?#]/)[0]
        : this.router.url;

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
