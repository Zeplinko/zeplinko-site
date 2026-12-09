import { TestBed } from '@angular/core/testing';

import { LogoComponent } from './logo.component';

describe('LogoComponent', () => {
  const render = (inverse: boolean) => {
    const fixture = TestBed.createComponent(LogoComponent);
    fixture.componentRef.setInput('inverse', inverse);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('draws a dark mark and ink wordmark by default', () => {
    const host = render(false);
    expect(host.querySelector('rect')?.getAttribute('fill')).toBe('#12161D');
    expect(host.querySelector('path')?.getAttribute('stroke')).toBe('#FFFFFF');
    expect(host.querySelector('span')?.classList).toContain('text-ink');
    expect(host.textContent?.trim()).toBe('Zeplinko');
  });

  it('draws a light mark and white wordmark when inverse', () => {
    const host = render(true);
    expect(host.querySelector('rect')?.getAttribute('fill')).toBe('#FFFFFF');
    expect(host.querySelector('path')?.getAttribute('stroke')).toBe('#12161D');
    expect(host.querySelector('span')?.classList).toContain('text-white');
  });

  it('hides the mark from assistive technology', () => {
    expect(
      render(false).querySelector('svg')?.getAttribute('aria-hidden'),
    ).toBe('true');
  });
});
