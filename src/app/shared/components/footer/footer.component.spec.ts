import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FooterComponent, footerProjects } from './footer.component';
import { DataService } from '../../services/data.service';
import {
  PROJECT_FIXTURES,
  STUB_DATA_SERVICE,
} from '../../../data/test-fixtures';
import { Project } from '../../../data/interfaces';

describe('FooterComponent', () => {
  let fixture: ComponentFixture<FooterComponent>;
  let host: HTMLElement;

  const hrefOf = (scope: string, name: string) =>
    Array.from(host.querySelectorAll<HTMLAnchorElement>(`${scope} a`))
      .find((a) => a.textContent?.trim() === name)
      ?.getAttribute('href');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [
        provideRouter([]),
        { provide: DataService, useValue: STUB_DATA_SERVICE },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FooterComponent);
    host = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('names the Foundation links after the sections they open', () => {
    const foundation = 'nav[aria-labelledby="foot-foundation"]';
    expect(hrefOf(foundation, 'How Zeplinko is run')).toBe('/foundation');
    expect(hrefOf(foundation, 'Who does what')).toBe('/foundation#roles');
    expect(hrefOf(foundation, 'Project lifecycle')).toBe(
      '/foundation#lifecycle',
    );
    expect(hrefOf(foundation, 'Trademarks')).toBe('/foundation#marks');
  });

  it('links every policy', () => {
    const policies = 'nav[aria-labelledby="foot-policies"]';
    expect(hrefOf(policies, 'Security')).toBe('/security');
    expect(hrefOf(policies, 'Code of Conduct')).toBe('/code-of-conduct');
    expect(hrefOf(policies, 'Privacy')).toBe('/privacy');
  });

  it('builds project links from the data: website if live, else the repository', () => {
    const projects = 'nav[aria-labelledby="foot-projects"]';
    const names = Array.from(host.querySelectorAll(`${projects} a`)).map((a) =>
      a.textContent?.trim(),
    );
    // Fixtures: Beta (order 1) and Alpha (order 2) are the Active projects.
    expect(names).toEqual(['Beta Lib', 'Alpha Lib', 'All projects']);
    expect(hrefOf(projects, 'Alpha Lib')).toBe(
      'https://alpha-lib.zeplinko.org',
    );
    expect(hrefOf(projects, 'Beta Lib')).toBe(
      'https://github.com/Zeplinko/beta-lib',
    );
    expect(hrefOf(projects, 'All projects')).toBe('/projects');
  });

  it('keeps the phone link grid in step with the policies', () => {
    const phone = 'ul[aria-label="Footer"]';
    expect(hrefOf(phone, 'Foundation')).toBe('/foundation');
    expect(hrefOf(phone, 'Privacy')).toBe('/privacy');
  });

  it('shows the current year in the copyright line', () => {
    expect(host.querySelector('p')?.textContent).toContain(
      `© ${new Date().getFullYear()} Zeplinko and contributors.`,
    );
  });

  it('names no single license, since projects may choose their own', () => {
    expect(host.textContent).not.toContain('Apache');
    expect(hrefOf('footer', 'License')).toBeUndefined();
  });

  describe('footerProjects', () => {
    it('keeps only Active projects, by order, at most three', () => {
      const active = (id: string, order: number): Project => ({
        ...PROJECT_FIXTURES[0],
        id,
        order,
      });
      const result = footerProjects([
        active('d', 4),
        PROJECT_FIXTURES[2], // incubating
        active('b', 2),
        active('a', 1),
        PROJECT_FIXTURES[3], // attic
        active('c', 3),
      ]);
      expect(result.map((p) => p.id)).toEqual(['a', 'b', 'c']);
    });
  });
});
