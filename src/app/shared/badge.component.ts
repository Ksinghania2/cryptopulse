import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge" [ngClass]="variant">{{ label }}</span>
  `,
  styles: [`
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px;
      font-size: .65rem;
      font-weight: 600;
      border-radius: 999px;
      text-transform: uppercase;
    }
    .badge.gold { background: rgba(55, 114, 255, .2); color: var(--accent); }
    .badge.blue { background: rgba(55, 114, 255, .2); color: var(--accent); }
    .badge.red { background: rgba(237, 141, 130, .2); color: var(--down); }
    .badge.green { background: rgba(131, 210, 160, .2); color: var(--up); }
  `]
})
export class BadgeComponent {
  @Input() variant: 'gold' | 'blue' | 'red' | 'green' = 'blue';
  @Input() label = '';
}
