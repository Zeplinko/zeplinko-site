import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  signal,
} from '@angular/core';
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
  paths: 'subset',
  queryParams: 'ignored',
  matrixParams: 'ignored',
  fragment: 'ignored',
};

interface NavItem {
  name: string;
  path: string;
  fragment?: string;
  // In-page links (Get involved) are never marked as the current page.
  match?: IsActiveMatchOptions;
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
  readonly navItems: NavItem[] = [
    { name: 'Projects', path: '/projects', match: SECTION_MATCH },
    { name: 'Foundation', path: '/foundation', match: SECTION_MATCH },
    { name: 'Get involved', path: '/', fragment: 'involved' },
    { name: 'Security', path: '/security', match: SECTION_MATCH },
  ];

  constructor(router: Router, destroyRef: DestroyRef) {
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

  /** Closes the phone menu and returns focus to its button (Escape). */
  closeAndFocus(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.menuToggle?.nativeElement.focus();
  }
}
