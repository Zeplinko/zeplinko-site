import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { of } from 'rxjs';

import {
  FoundationComponent,
  LIFECYCLE,
  TOC,
  isPlaceholderHandle,
} from './foundation.component';
import { DataService } from '../shared/services/data.service';
import { STUB_DATA_SERVICE } from '../data/test-fixtures';
import { registerIcons } from '../shared/icons';

describe('FoundationComponent', () => {
  let fixture: ComponentFixture<FoundationComponent>;
  let host: HTMLElement;

  const setUp = async (data: Partial<DataService>) => {
    await TestBed.configureTestingModule({
      imports: [FoundationComponent],
      providers: [provideRouter([]), { provide: DataService, useValue: data }],
    }).compileComponents();
    registerIcons(
      TestBed.inject(MatIconRegistry),
      TestBed.inject(DomSanitizer),
    );
    fixture = TestBed.createComponent(FoundationComponent);
    host = fixture.nativeElement;
    fixture.detectChanges();
  };

  describe('with stewards', () => {
    beforeEach(() => setUp(STUB_DATA_SERVICE));

    it('links every contents entry to a section on the page, in both contents lists', () => {
      const sectionIds = Array.from(host.querySelectorAll('section[id]')).map(
        (s) => s.id,
      );
      expect(sectionIds).toEqual(TOC.map((e) => e.id));

      const lists = [
        host.querySelector('nav[aria-labelledby="toc-h"]')!,
        host.querySelector('details nav')!,
      ];
      for (const list of lists) {
        const fragments = Array.from(list.querySelectorAll('a')).map((a) =>
          new URL(a.href).hash.slice(1),
        );
        expect(fragments).toEqual(sectionIds);
        for (const a of Array.from(list.querySelectorAll('a'))) {
          expect(new URL(a.href).pathname).toBe('/foundation');
        }
      }
    });

    it('renders the stewards as GitHub links', () => {
      const links = Array.from(
        host.querySelectorAll<HTMLAnchorElement>('#roles > p a'),
      );
      expect(links.map((a) => a.textContent?.trim())).toEqual([
        'Ada Steward',
        'Grace Steward',
      ]);
      expect(links[0].getAttribute('href')).toBe(
        'https://github.com/ada-steward',
      );
    });

    it('has a lifecycle row for the proposal and each status', () => {
      const rows = host.querySelectorAll('#lifecycle tbody tr');
      expect(rows.length).toBe(4);
      const badges = Array.from(
        host.querySelectorAll('#lifecycle tbody app-status-badge'),
      ).map((b) => b.textContent?.trim());
      expect(badges).toEqual(['Incubating', 'Active', 'Attic']);
      expect(rows[0].textContent).toContain('Proposal');
      // The phone layout lists the same stages.
      expect(host.querySelectorAll('#lifecycle dl > div').length).toBe(
        LIFECYCLE.length,
      );
    });

    it('ends the lifecycle with the proposal form in this repository', () => {
      const link = host.querySelector<HTMLAnchorElement>('#lifecycle > a')!;
      expect(link.textContent).toContain('Open a project proposal');
      expect(link.getAttribute('href')).toBe(
        'https://github.com/Zeplinko/zeplinko-site/issues/new?template=project-proposal.yml',
      );
    });

    it('links the short policy sections to their full pages', () => {
      expect(
        host.querySelector('#security a.z-link-arrow')?.getAttribute('href'),
      ).toBe('/security');
      expect(
        host.querySelector('#conduct a.z-link-arrow')?.getAttribute('href'),
      ).toBe('/code-of-conduct');
    });

    it('gives the conduct contact as an email link', () => {
      expect(
        host.querySelector('#conduct a[href^="mailto:"]')?.getAttribute('href'),
      ).toBe('mailto:conduct@zeplinko.org');
    });

    it('shows the website checklist with check icons', () => {
      const items = host.querySelectorAll('#sites li');
      expect(items.length).toBe(6);
      expect(items[0].querySelector('mat-icon svg')).toBeTruthy();
    });
  });

  describe('with a placeholder steward', () => {
    beforeEach(() =>
      setUp({
        stewards$: of([{ name: '[STEWARD NAME]', github: '[GITHUB HANDLE]' }]),
      }),
    );

    it('shows the placeholder as text, not as a broken GitHub link', () => {
      const p = host.querySelector('#roles > p')!;
      expect(p.querySelector('a')).toBeNull();
      expect(p.textContent).toContain('[STEWARD NAME]');
    });
  });

  it('recognises placeholder handles', () => {
    expect(isPlaceholderHandle('[GITHUB HANDLE]')).toBeTrue();
    expect(isPlaceholderHandle('ShivamNagpal')).toBeFalse();
  });
});
