import { TestBed } from '@angular/core/testing';

import { ProjectCardComponent } from './project-card.component';
import { Project } from '../../../data/interfaces';
import { PROJECT_FIXTURES } from '../../../data/test-fixtures';

describe('ProjectCardComponent', () => {
  const render = (project: Project) => {
    const fixture = TestBed.createComponent(ProjectCardComponent);
    fixture.componentRef.setInput('project', project);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const linkTexts = (host: HTMLElement) =>
    Array.from(host.querySelectorAll('a')).map((a) => a.textContent?.trim());

  it('shows the name, badge, summary, language and version', () => {
    const host = render(PROJECT_FIXTURES[0]);
    expect(host.querySelector('h3')?.textContent?.trim()).toBe('Alpha Lib');
    expect(host.querySelector('app-status-badge')?.textContent?.trim()).toBe(
      'Active',
    );
    expect(host.textContent).toContain('Alpha summary.');
    expect(host.textContent).toContain('Java');
    expect(host.textContent).toContain('v2.0.0');
  });

  it('links Website only when the project has a websiteUrl', () => {
    expect(linkTexts(render(PROJECT_FIXTURES[0]))).toContain(
      'Website of Alpha Lib',
    );
    const withoutSite = render(PROJECT_FIXTURES[1]);
    expect(linkTexts(withoutSite)).not.toContain('Website of Beta Lib');
    expect(linkTexts(withoutSite)).toContain('Source code of Beta Lib');
  });

  it('links the name to the website, else the repository', () => {
    expect(
      render(PROJECT_FIXTURES[1]).querySelector('h3 a')?.getAttribute('href'),
    ).toBe('https://github.com/Zeplinko/beta-lib');
  });

  it('shows "No release yet" and a dashed border for an incubating project', () => {
    const host = render(PROJECT_FIXTURES[2]);
    expect(host.textContent).toContain('No release yet');
    expect(host.querySelector('article')?.classList).toContain('border-dashed');
    expect(host.querySelector('article')?.classList).toContain('bg-paper');
  });
});
