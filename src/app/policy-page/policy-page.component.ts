import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MarkdownComponent, provideMarkdown } from 'ngx-markdown';

export interface PolicyRouteData {
  title: string; // browser title: "<title> · Zeplinko"
  heading: string; // the page H1
  description: string;
  source: string; // Markdown file under /assets/policies, checked by validate-content
  updated: string; // ISO date the policy last changed
}

// One component for /security, /code-of-conduct and /privacy. The Markdown is
// fetched over HttpClient, so the transfer cache puts the rendered text into
// the prerendered HTML.
@Component({
  selector: 'app-policy-page',
  imports: [MarkdownComponent],
  providers: [provideMarkdown()],
  templateUrl: './policy-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PolicyPageComponent {
  readonly page: PolicyRouteData;

  constructor(route: ActivatedRoute) {
    this.page = route.snapshot.data as PolicyRouteData;
  }
}
