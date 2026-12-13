import { TestBed } from '@angular/core/testing';
import { Title, Meta } from '@angular/platform-browser';

import { SeoService } from './seo.service';

describe('SeoService', () => {
  let service: SeoService;
  let title: Title;
  let meta: Meta;

  beforeEach(() => {
    const existing = document.getElementById('json-ld');
    if (!existing) {
      const script = document.createElement('script');
      script.id = 'json-ld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    } else {
      existing.textContent = '';
    }

    TestBed.configureTestingModule({});
    service = TestBed.inject(SeoService);
    title = TestBed.inject(Title);
    meta = TestBed.inject(Meta);
  });

  it('should set browser title with brand suffix', () => {
    service.setMeta({
      title: 'Projects',
      description: 'Projects page',
      url: '/projects',
    });
    expect(title.getTitle()).toBe('Projects · Zeplinko');
  });

  it('should use the home title format when title is "Home"', () => {
    service.setMeta({ title: 'Home', description: 'd', url: '/' });
    expect(title.getTitle()).toBe(
      'Zeplinko · Open-source projects built to last',
    );
  });

  it('should update the description meta tag', () => {
    service.setMeta({
      title: 'Foundation',
      description: 'How Zeplinko is run.',
      url: '/foundation',
    });
    const tag = meta.getTag('name="description"');
    expect(tag?.content).toBe('How Zeplinko is run.');
  });

  it('should set og:title with brand suffix', () => {
    service.setMeta({ title: 'Projects', description: 'd', url: '/projects' });
    const og = meta.getTag('property="og:title"');
    expect(og?.content).toBe('Projects · Zeplinko');
  });

  it('should add the robots noindex tag only when asked, and remove it again', () => {
    service.setMeta({
      title: 'Page not found',
      description: 'd',
      url: '/missing',
      noindex: true,
    });
    expect(meta.getTag('name="robots"')?.content).toBe('noindex');

    service.setMeta({ title: 'Home', description: 'd', url: '/' });
    expect(meta.getTag('name="robots"')).toBeNull();
  });

  it('should drop the canonical link and og:url on noindex pages, and add them back after', () => {
    const canonical = () =>
      document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    service.setMeta({
      title: 'Page not found',
      description: 'd',
      url: '/missing',
      noindex: true,
    });
    expect(canonical()).toBeNull();
    expect(meta.getTag('property="og:url"')).toBeNull();

    service.setMeta({ title: 'Projects', description: 'd', url: '/projects' });
    expect(canonical()?.href).toBe('https://zeplinko.org/projects/');
    expect(meta.getTag('property="og:url"')?.content).toBe(
      'https://zeplinko.org/projects/',
    );
  });

  it('should write JSON to the json-ld script element', () => {
    service.setStructuredData({
      '@context': 'https://schema.org',
      '@type': 'Organization',
    });
    const el = document.getElementById('json-ld')!;
    expect(el.textContent).toContain('"Organization"');
  });

  it('should remove the json-ld element when called with null, and add it back with data', () => {
    service.setStructuredData({ '@type': 'X' });
    service.setStructuredData(null);
    expect(document.getElementById('json-ld')).toBeNull();

    service.setStructuredData({ '@type': 'Organization' });
    const el = document.getElementById('json-ld')!;
    expect(el.getAttribute('type')).toBe('application/ld+json');
    expect(el.textContent).toContain('"Organization"');
  });

  it('should make canonical URL absolute with trailing slash', () => {
    service.setMeta({ title: 'Projects', description: 'd', url: '/projects' });
    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    expect(canonical?.href).toBe('https://zeplinko.org/projects/');
  });

  it('should leave the root canonical URL untouched', () => {
    service.setMeta({ title: 'Home', description: 'd', url: '/' });
    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    expect(canonical?.href).toBe('https://zeplinko.org/');
  });

  it('should set og:url with trailing slash to match canonical', () => {
    service.setMeta({
      title: 'News',
      description: 'd',
      url: '/news/first-post',
    });
    const og = meta.getTag('property="og:url"');
    expect(og?.content).toBe('https://zeplinko.org/news/first-post/');
  });

  it('normalizes the pathname while preserving query values', () => {
    const cases = [
      { url: '/projects?status=active', expected: '/projects/?status=active' },
      { url: '/projects/?status=active', expected: '/projects/?status=active' },
      { url: '/?status=active', expected: '/?status=active' },
      {
        url: '/projects?next=/foundation/',
        expected: '/projects/?next=/foundation/',
      },
      {
        url: '/projects?next=%2Ffoundation%2F&q=Commons%20Lang',
        expected: '/projects/?next=%2Ffoundation%2F&q=Commons%20Lang',
      },
    ];

    for (const { url, expected } of cases) {
      service.setMeta({ title: 'Projects', description: 'd', url });

      expectCanonicalAndOpenGraphUrl(`https://zeplinko.org${expected}`, url);
    }
  });

  it('normalizes fragment and absolute URLs without adding extra pathname slashes', () => {
    const cases = [
      { url: '/foundation/', expected: 'https://zeplinko.org/foundation/' },
      {
        url: '/foundation#lifecycle',
        expected: 'https://zeplinko.org/foundation/#lifecycle',
      },
      {
        url: '/foundation#lifecycle/',
        expected: 'https://zeplinko.org/foundation/#lifecycle/',
      },
      {
        url: 'https://zeplinko.org/projects/commons-lang-ext?tab=2#releases',
        expected:
          'https://zeplinko.org/projects/commons-lang-ext/?tab=2#releases',
      },
    ];

    for (const { url, expected } of cases) {
      service.setMeta({ title: 'Foundation', description: 'd', url });

      expectCanonicalAndOpenGraphUrl(expected, url);
    }
  });

  function expectCanonicalAndOpenGraphUrl(expected: string, context: string) {
    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    expect(canonical?.href).withContext(context).toBe(expected);
    expect(meta.getTag('property="og:url"')?.content)
      .withContext(context)
      .toBe(expected);
  }
});
