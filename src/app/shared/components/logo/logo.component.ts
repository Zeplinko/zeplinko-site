import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

// The Zeplinko mark plus wordmark. `inverse` is the light-on-dark version used
// in the footer. The mark is the mockups' placeholder until the final logo.
@Component({
  selector: 'app-logo',
  templateUrl: './logo.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center gap-2.5' },
})
export class LogoComponent {
  @Input() inverse = false;
}
