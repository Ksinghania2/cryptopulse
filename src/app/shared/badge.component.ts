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
    .badge.gold { background: var(--accent-bg); color: var(--accent); }
    .badge.blue { background: var(--accent-bg); color: var(--accent); }
    .badge.red { background: var(--down-bg); color: var(--down); }
    .badge.green { background: var(--up-bg); color: var(--up); }
  `]
})
export class BadgeComponent {
  @Input() variant: 'gold' | 'blue' | 'red' | 'green' = 'blue';
  @Input() label = '';
}