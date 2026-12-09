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
