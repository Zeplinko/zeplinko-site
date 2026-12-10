import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

// The Zeplinko mark plus wordmark. `inverse` is the light-on-dark version used
// in the footer. The mark is src/assets/brand/logo.svg drawn inline: the large
// drawing, which is for 24 px and up (see "Brand files" in AGENTS.md).
@Component({
  selector: 'app-logo',
  templateUrl: './logo.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center gap-2.5' },
})
export class LogoComponent {
  @Input() inverse = false;

  get color(): string {
    return this.inverse ? '#FFFFFF' : '#12161D';
  }
}
