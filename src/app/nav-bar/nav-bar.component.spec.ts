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

  it('marks the current section with aria-current, whatever its filters', async () => {
    await router.navigateByUrl('/projects?status=active');
    fixture.detectChanges();

    expect(link('Projects').getAttribute('aria-current')).toBe('page');
    expect(link('Projects').classList).toContain('active');
    expect(link('Foundation').hasAttribute('aria-current')).toBeFalse();
  });

  it('marks no section on a page under it, such as a 404', async () => {
    await router.navigateByUrl('/projects/alpha-lib');
    fixture.detectChanges();

    expect(link('Projects').hasAttribute('aria-current')).toBeFalse();
  });

  it('closes the phone menu when focus moves out of the header, and locks the page scroll while open', () => {
    menuButton().click();
    fixture.detectChanges();
    expect(document.body.classList).toContain('overflow-hidden');

    const header: HTMLElement = fixture.nativeElement.querySelector('header');
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    header.dispatchEvent(
      new FocusEvent('focusout', { relatedTarget: outside, bubbles: true }),
    );
    fixture.detectChanges();
    outside.remove();

    expect(list().classList).not.toContain('is-open');
    expect(document.body.classList).not.toContain('overflow-hidden');
  });

  it('links the three sections and GitHub, with no Get involved tab', () => {
    const names = Array.from(fixture.nativeElement.querySelectorAll('a'))
      .map((a) => (a as HTMLElement).textContent?.trim())
      .filter((name) => name !== 'Zeplinko');
    expect(names).toEqual(['Projects', 'Foundation', 'Security', 'GitHub']);
    expect(link('GitHub').getAttribute('href')).toBe(
      'https://github.com/Zeplinko',
    );
  });
});
