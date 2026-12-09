import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

// Stroke icons drawn in currentColor on a 24×24 grid. Registered once at
// start-up (see AppModule) and used as <mat-icon svgIcon="name" />, so no icon
// font or network request is needed.
const STROKE =
  'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

export const ICONS: Record<string, string> = {
  menu: `<svg ${STROKE}><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  close: `<svg ${STROKE}><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  arrow_forward: `<svg ${STROKE}><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  search: `<svg ${STROKE}><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  check: `<svg ${STROKE}><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  code: `<svg ${STROKE}><path d="M16 18l6-6-6-6"/><path d="M8 6l-6 6 6 6"/></svg>`,
};

export function registerIcons(
  registry: MatIconRegistry,
  sanitizer: DomSanitizer,
): void {
  for (const [name, svg] of Object.entries(ICONS)) {
    // The SVGs are constants defined above, never user input.
    registry.addSvgIconLiteral(name, sanitizer.bypassSecurityTrustHtml(svg));
  }
}
