import { TestBed } from '@angular/core/testing';

import { LogoComponent } from './logo.component';

describe('LogoComponent', () => {
  const render = (inverse: boolean) => {
    const fixture = TestBed.createComponent(LogoComponent);
    fixture.componentRef.setInput('inverse', inverse);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('draws an ink mark and ink wordmark by default', () => {
    const host = render(false);
    const svg = host.querySelector('svg');
    expect(svg?.getAttribute('fill')).toBe('#12161D');
    expect(svg?.querySelector('path')?.getAttribute('stroke')).toBe('#12161D');
    expect(host.querySelector('span')?.classList).toContain('text-ink');
    expect(host.textContent?.trim()).toBe('Zeplinko');
  });

  it('draws a white mark and white wordmark when inverse', () => {
    const host = render(true);
    const svg = host.querySelector('svg');
    expect(svg?.getAttribute('fill')).toBe('#FFFFFF');
    expect(svg?.querySelector('path')?.getAttribute('stroke')).toBe('#FFFFFF');
    expect(host.querySelector('span')?.classList).toContain('text-white');
  });

  it('draws the large mark: an open ring at the start and a solid end dot', () => {
    const svg = render(false).querySelector('svg');
    expect(svg?.querySelector('path[fill-rule="evenodd"]')).not.toBeNull();
    expect(svg?.querySelector('circle')?.getAttribute('r')).toBe('17');
  });

  it('is never drawn below 24 px, where the ring closes up', () => {
    for (const inverse of [false, true]) {
      const classes = render(inverse)
        .querySelector('svg')
        ?.getAttribute('class');
      expect(classes).toContain('h-6');
      expect(classes).not.toMatch(/h-[1-5]\b|h-\[(1\d|2[0-3])px\]/);
    }
  });

  it('hides the mark from assistive technology', () => {
    expect(
      render(false).querySelector('svg')?.getAttribute('aria-hidden'),
    ).toBe('true');
  });
});
