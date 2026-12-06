import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-price-change',
  standalone: true,
  imports: [CommonModule],
  template: `\n  <span class="price-change">\n    <span *ngIf="change >= 0" class="up">▲</span>\n    <span *ngIf="change < 0" class="down">▼</span>\n    {{ price | currency:'USD':'symbol': '1.2-2' }}\n    <span *ngIf="change !== null">{{ change > 0 ? '+' : '' }}{{ change }}%</span>\n  </span>\n  `,
  styles: [`\n    .price-change {\n      display: inline-flex;\n      align-items: center;\n      gap: 2px;\n      font-size: .75rem;\n    }\n    .price-change span.up { color: var(--up); }\n    .price-change span.down { color: var(--down); }\n  `],
})
export class PriceChangeComponent implements OnInit {
  @Input() price = 0;
  @Input() change = null as number | null;

  ngOnInit() {}
}