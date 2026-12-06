import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [],
  template: `
    <div class="page-header">
      <div>
        <p class="kicker">{{ kicker }}</p>
        <h1>{{ title }}</h1>
      </div>
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    .page-header {
      margin-bottom: 24px;
    }
    .page-header h1 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 600;
    }
    .page-header .kicker {
      color: var(--text-muted);
      font-size: .65rem;
      font-weight: 700;
      letter-spacing: .1em;
      text-transform: uppercase;
    }
  `]
})
export class PageHeaderComponent {
  @Input() kicker = '';
  @Input() title = '';
}