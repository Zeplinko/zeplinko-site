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
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
