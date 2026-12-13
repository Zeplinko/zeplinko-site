import { Inject, Injectable, DOCUMENT } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

const SITE_NAME = 'Zeplinko';
const SITE_URL = 'https://zeplinko.org';
const DEFAULT_OG_IMAGE = '/assets/og-image.png';
const JSON_LD_ELEMENT_ID = 'json-ld';

export interface SeoMetadata {
  title: string;
  description: string;
  url: string;
  type?: 'website' | 'article';
  ogImage?: string;
  noindex?: boolean;
}

@Injectable({ providedIn: 'root' })
export class SeoService {
  constructor(
    private readonly title: Title,
    private readonly meta: Meta,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {}

  setMeta(metadata: SeoMetadata): void {
    const isHome = metadata.title === 'Home';
    const fullTitle = isHome
      ? `${SITE_NAME} · Open-source projects built to last`
      : `${metadata.title} · ${SITE_NAME}`;

    const canonicalUrl = this.withTrailingSlash(
      this.toAbsoluteUrl(metadata.url),
    );
    const ogImage = this.toAbsoluteUrl(metadata.ogImage ?? DEFAULT_OG_IMAGE);
    const type = metadata.type ?? 'website';

    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: metadata.description });
    if (metadata.noindex) {
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
    } else {
      this.meta.removeTag('name="robots"');
    }
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({
      property: 'og:description',
      content: metadata.description,
    });
    this.meta.updateTag({ property: 'og:type', content: type });
    this.meta.updateTag({ property: 'og:image', content: ogImage });
    this.meta.updateTag({
      name: 'twitter:card',
      content: 'summary_large_image',
    });
    this.meta.updateTag({ name: 'twitter:title', content: fullTitle });
    this.meta.updateTag({
      name: 'twitter:description',
      content: metadata.description,
    });
    this.meta.updateTag({ name: 'twitter:image', content: ogImage });

    // A noindex page (the 404) has no address of its own to point search
    // engines or link previews at, so it carries no canonical link or og:url.
    // Its prerendered copy is served as 404.html for every unknown path.
    if (metadata.noindex) {
      this.removeCanonical();
      this.meta.removeTag('property="og:url"');
    } else {
      this.setCanonical(canonicalUrl);
      this.meta.updateTag({ property: 'og:url', content: canonicalUrl });
    }
  }

  // Pages without structured data carry no JSON-LD element at all: some
  // validators report an empty one as an error.
  setStructuredData(data: object | null): void {
    let el = this.document.getElementById(JSON_LD_ELEMENT_ID);
    if (!data) {
      el?.remove();
      return;
    }
    if (!el) {
      el = this.document.createElement('script');
      el.id = JSON_LD_ELEMENT_ID;
      el.setAttribute('type', 'application/ld+json');
      this.document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(data);
  }

  private toAbsoluteUrl(pathOrUrl: string): string {
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      return pathOrUrl;
    }
    const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
    return `${SITE_URL}${path}`;
  }

  // Cloudflare Pages 308-redirects non-trailing-slash URLs to the trailing-slash
  // form (e.g. /about → /about/), and the sitemap uses the trailing-slash form.
  // Canonical / og:url must match the sitemap to avoid Search Console flagging
  // pages as "Page with redirect".
  private withTrailingSlash(absoluteUrl: string): string {
    const url = new URL(absoluteUrl);
    if (!url.pathname.endsWith('/')) {
      url.pathname += '/';
    }
    return url.toString();
  }

  private removeCanonical(): void {
    this.document.querySelector('link[rel="canonical"]')?.remove();
  }

  private setCanonical(absoluteUrl: string): void {
    let link = this.document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', absoluteUrl);
  }
}
