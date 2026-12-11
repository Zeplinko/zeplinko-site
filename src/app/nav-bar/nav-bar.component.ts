import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  type IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { filter } from 'rxjs';
import { LogoComponent } from '../shared/components/logo/logo.component';

const SECTION_MATCH: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'ignored',
  matrixParams: 'ignored',
  fragment: 'ignored',
};

interface NavItem {
  name: string;
  path: string;
}

@Component({
  selector: 'app-nav-bar',
  imports: [RouterLink, RouterLinkActive, MatIcon, LogoComponent],
  templateUrl: './nav-bar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './nav-bar.component.scss',
})
export class NavBarComponent {
  @ViewChild('menuToggle') private menuToggle?: ElementRef<HTMLButtonElement>;

  readonly isOpen = signal(false);
  // Each link is current on its own page, whatever the filters or #section.
  // Paths must match exactly: a 404 such as /security/anything is not part of
  // the Security page.
  readonly sectionMatch = SECTION_MATCH;
  readonly navItems: NavItem[] = [
    { name: 'Projects', path: '/projects' },
    { name: 'Foundation', path: '/foundation' },
    { name: 'Security', path: '/security' },
  ];

  constructor(router: Router, destroyRef: DestroyRef) {
    // While the phone menu covers the page, the page behind it doesn't scroll.
    const body = inject(DOCUMENT).body;
    effect(() => body.classList.toggle('overflow-hidden', this.isOpen()));

    // Close the phone menu whenever a navigation completes, including
    // back/forward, not only when one of its own links is clicked.
    router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe(() => this.isOpen.set(false));
  }

  toggle(): void {
    this.isOpen.update((open) => !open);
  }

  /**
   * Closes the phone menu when keyboard focus leaves the header, so focus
   * never lands on page links hidden under the open panel.
   */
  onFocusOut(event: FocusEvent): void {
    const header = event.currentTarget as HTMLElement;
    const next = event.relatedTarget as Node | null;
    if (this.isOpen() && next && !header.contains(next)) {
      this.isOpen.set(false);
    }
  }

  /** Closes the phone menu and returns focus to its button (Escape). */
  closeAndFocus(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.menuToggle?.nativeElement.focus();
  }
}
