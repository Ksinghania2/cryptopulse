import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `\n  <span class="badge" [ngClass]="variant">{{ label }}</span>\n  `,
  styles: [`\n    .badge {\n      display: inline-flex;\n      align-items: center;\n      gap: 4px;\n      padding: 4px 8px;\n      font-size: .65rem;\n      font-weight: 600;\n      border-radius: 999px;\n      text-transform: uppercase;\n    }\n    .badge.gold { background: rgba(252, 213, 53, .2); color: #fcd535; }\n    .badge.blue { background: rgba(55, 114, 255, .2); color: var(--accent); }\n    .badge.red { background: rgba(237, 141, 130, .2); color: var(--down); }\n    .badge.green { background: rgba(131, 210, 160, .2); color: var(--up); }\n  `],
})
export class BadgeComponent implements OnInit {
  @Input() variant: 'gold' | 'blue' | 'red' | 'green' = 'blue';

  @Input() label = '';

  ngOnInit() {}
}