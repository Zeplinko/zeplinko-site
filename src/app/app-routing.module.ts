import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./home/home.component').then((m) => m.HomeComponent),
    data: {
      title: 'Home',
      description:
        'Zeplinko hosts independent open-source projects under one roof, with shared rules for licensing, releases and security.',
    },
  },
  {
    path: 'projects',
    loadComponent: () =>
      import('./projects/projects.component').then((m) => m.ProjectsComponent),
    data: {
      title: 'Projects',
      description:
        'Every Zeplinko project, with its status, latest release and Maven coordinates. Search by name, description or artifact.',
      // ?status= and ?q= are filters on the same page, not separate pages.
      canonicalIgnoresQuery: true,
    },
  },
  {
    path: 'foundation',
    loadComponent: () =>
      import('./foundation/foundation.component').then(
        (m) => m.FoundationComponent,
      ),
    data: {
      title: 'Foundation',
      description:
        'How Zeplinko is run: roles, the project lifecycle, releases, project websites, security, conduct and trademarks.',
    },
  },
  {
    path: 'security',
    loadComponent: () =>
      import('./policy-page/policy-page.component').then(
        (m) => m.PolicyPageComponent,
      ),
    data: {
      title: 'Security',
      heading: 'Security policy',
      description:
        'How to report a vulnerability in a Zeplinko project privately, what happens next, and which versions get security fixes.',
      source: '/assets/policies/security.md',
      updated: '2026-12-08',
    },
  },
  {
    path: 'code-of-conduct',
    loadComponent: () =>
      import('./policy-page/policy-page.component').then(
        (m) => m.PolicyPageComponent,
      ),
    data: {
      title: 'Code of Conduct',
      heading: 'Code of Conduct',
      description:
        'The Code of Conduct for every Zeplinko space, and how to report a concern.',
      source: '/assets/policies/code-of-conduct.md',
      updated: '2026-12-08',
    },
  },
  {
    path: 'privacy',
    loadComponent: () =>
      import('./policy-page/policy-page.component').then(
        (m) => m.PolicyPageComponent,
      ),
    data: {
      title: 'Privacy',
      heading: 'Privacy policy',
      description:
        'zeplinko.org uses no analytics, no cookies and no third-party requests. What Cloudflare processes to host the site.',
      source: '/assets/policies/privacy.md',
      updated: '2026-12-08',
    },
  },
  // Keep last so dynamic routes can handle URLs without prerendered HTML.
  {
    path: '**',
    loadComponent: () =>
      import('./not-found/not-found.component').then(
        (m) => m.NotFoundComponent,
      ),
    data: {
      title: 'Page not found',
      description: 'The requested page could not be found.',
      noindex: true,
    },
  },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      scrollPositionRestoration: 'top',
      anchorScrolling: 'enabled',
      // The router scrolls to #fragments itself and ignores CSS
      // scroll-margin, so leave room above the target heading here.
      scrollOffset: [0, 24],
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
