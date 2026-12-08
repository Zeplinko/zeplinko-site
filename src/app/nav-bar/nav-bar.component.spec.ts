import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterModule, Routes } from '@angular/router';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

import { NavBarComponent } from './nav-bar.component';
import { registerIcons } from '../shared/icons';

@Component({ template: '' })
class RouteStubComponent {}

const testRoutes: Routes = [
  { path: '', component: RouteStubComponent },
  { path: 'projects', component: RouteStubComponent },
  { path: 'projects/:id', component: RouteStubComponent },
  { path: 'foundation', component: RouteStubComponent },
  { path: 'security', component: RouteStubComponent },
];

describe('NavBarComponent', () => {
  let fixture: ComponentFixture<NavBarComponent>;
  let host: HTMLElement;
  let router: Router;

  const menuButton = () =>
    host.querySelector<HTMLButtonElement>('button[aria-controls="site-nav"]')!;
  const list = () => host.querySelector<HTMLUListElement>('#site-nav')!;
  const link = (name: string) =>
    Array.from(host.querySelectorAll<HTMLAnchorElement>('#site-nav a')).find(
      (a) => a.textContent?.trim() === name,
    )!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot(testRoutes), NavBarComponent],
    }).compileComponents();
    registerIcons(
      TestBed.inject(MatIconRegistry),
      TestBed.inject(DomSanitizer),
    );

    fixture = TestBed.createComponent(NavBarComponent);
    host = fixture.nativeElement;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('opens and closes the phone menu from its button', () => {
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    expect(menuButton().getAttribute('aria-label')).toBe('Open menu');
    expect(list().classList).not.toContain('is-open');

    menuButton().click();
    fixture.detectChanges();
    expect(menuButton().getAttribute('aria-expanded')).toBe('true');
    expect(menuButton().getAttribute('aria-label')).toBe('Close menu');
    expect(list().classList).toContain('is-open');

    menuButton().click();
    fixture.detectChanges();
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    expect(list().classList).not.toContain('is-open');
  });

  it('closes on Escape and returns focus to the menu button', () => {
    menuButton().click();
    fixture.detectChanges();
    link('Projects').focus();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menuButton());
  });

  it('ignores Escape while the menu is closed', () => {
    const other = document.createElement('button');
    document.body.appendChild(other);
    other.focus();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(document.activeElement).toBe(other);
    other.remove();
  });

  it('closes the menu when a navigation completes', async () => {
    menuButton().click();
    fixture.detectChanges();

    await router.navigateByUrl('/foundation');
    fixture.detectChanges();

    expect(list().classList).not.toContain('is-open');
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');
  });

  it('marks the current section with aria-current, including its sub-pages', async () => {
    await router.navigateByUrl('/projects/alpha-lib?status=active');
    fixture.detectChanges();

    expect(link('Projects').getAttribute('aria-current')).toBe('page');
    expect(link('Projects').classList).toContain('active');
    expect(link('Foundation').hasAttribute('aria-current')).toBeFalse();
    // An in-page link on Home is never the current page.
    await router.navigateByUrl('/');
    fixture.detectChanges();
    expect(link('Get involved').hasAttribute('aria-current')).toBeFalse();
  });

  it('links Get involved to the Home section and GitHub to the org', () => {
    expect(link('Get involved').getAttribute('href')).toBe('/#involved');
    expect(link('GitHub').getAttribute('href')).toBe(
      'https://github.com/Zeplinko',
    );
  });
});
