import {
  LocationStrategy,
  TrailingSlashPathLocationStrategy,
} from '@angular/common';
import { Provider } from '@angular/core';

// Cloudflare Pages serves each page at its trailing-slash URL and redirects
// the form without one, and canonical links and the sitemap use the slash
// too. Writing every URL with it, in router links and the address bar, keeps
// links free of redirects and the address bar equal to the canonical link.
export const TRAILING_SLASH_URLS: Provider = {
  provide: LocationStrategy,
  useClass: TrailingSlashPathLocationStrategy,
};
