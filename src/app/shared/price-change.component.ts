import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-price-change',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="price-change">
      {{ price | currency:'USD':'symbol':'1.2-2' }}
      <span *ngIf="hasChange" [class.up]="changeValue > 0" [class.down]="changeValue < 0" [class.neutral]="changeValue === 0">
        <span *ngIf="changeValue >= 0" class="up">▲</span>
        <span *ngIf="changeValue < 0" class="down">▼</span>
        {{ changeSign }}{{ changeValue | number:'1.2-2' }}%
      </span>
    </span>
  `,
  styles: [`
    .price-change {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-size: .75rem;
      font-variant-numeric: tabular-nums;
    }
    .price-change span.up { color: var(--up); }
    .price-change span.down { color: var(--down); }
    .price-change span.neutral { color: var(--text-muted); }
  `]
})
export class PriceChangeComponent {
  @Input() price = 0;
  @Input() change: number | null = null;

  get hasChange(): boolean { return this.change !== null; }
  get changeValue(): number { return this.change ?? 0; }
  get changeSign(): string { return this.changeValue > 0 ? '+' : ''; }
}
