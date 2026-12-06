import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ExplainService, ExplanationResponse, TimelineResponse, Candle } from '../explain.service';
import { PriceChangeComponent, StateMessageComponent } from '../shared';

@Component({
  selector: 'app-coin',
  standalone: true,
  imports: [CommonModule, RouterLink, PriceChangeComponent, StateMessageComponent, CurrencyPipe],
  templateUrl: './coin.component.html',
  styleUrl: './coin.component.scss',
  providers: [CurrencyPipe]
})
export class CoinComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private explain = inject(ExplainService);
  private destroyRef = inject(DestroyRef);
  private currency = inject(CurrencyPipe);

  symbol = '';
  loading = true;
  error = '';
  data: ExplanationResponse | null = null;
  candles: Candle[] = [];
  mode: 'simple' | 'pro' = 'simple';
  updatedAt: Date | null = null;

  ngOnInit() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.symbol = (params.get('symbol') || 'BTC').toUpperCase();
      this.load();
    });
  }

  load() {
    this.loading = true;
    this.error = '';
    this.explain.getExplanation(this.symbol).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: d => { this.data = d; this.updatedAt = new Date(); },
      error: () => { this.error = 'Could not load the explanation.'; }
    });
    this.explain.getTimeline(this.symbol).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (t: TimelineResponse) => { this.candles = t.candles || []; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  retry() { this.load(); }

  get move() { return this.data?.move; }
  get explanation() { return this.data?.explanation; }
  get evidence() { return this.data?.evidence || []; }

  get price(): number | null {
    if (!this.candles.length) return null;
    return this.candles[this.candles.length - 1].close;
  }

  get change(): number | null { return this.move ? this.move.pctChange : null; }

  formatPrice(n: number | null): string {
    return n == null ? '—' : this.currency.transform(n, 'USD', 'symbol', '1.2-2') ?? '—';
  }

  formatTime(ts: number): string {
    return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  private chartBounds(): { min: number; max: number; range: number } {
    if (!this.candles.length) return { min: 0, max: 0, range: 1 };
    const closes = this.candles.map(c => c.close);
    const min = Math.min(...closes);
    const max = Math.max(...closes);
    return { min, max, range: Math.max(max - min, 1) };
  }

  get chartLine(): string {
    if (this.candles.length < 2) return '';
    const { min, range } = this.chartBounds();
    const step = 100 / (this.candles.length - 1);
    return this.candles.map((c, i) => {
      const x = i * step;
      const y = 100 - ((c.close - min) / range) * 100;
      return `${i === 0 ? 'M' : 'L'} ${x},${y}`;
    }).join(' ');
  }

  get chartArea(): string {
    if (!this.chartLine) return '';
    return `${this.chartLine} L 100,100 L 0,100 Z`;
  }

  get markerX(): number | null {
    if (!this.move || this.candles.length < 2) return null;
    const idx = this.candles.findIndex(c => c.ts >= this.move!.endTs);
    const position = idx < 0 ? this.candles.length - 1 : idx;
    return (position / (this.candles.length - 1)) * 100;
  }

  get drivers(): Array<{ claim: string; evidence_ids: string[]; confidence: string }> {
    if (!this.explanation) return [];
    try { return JSON.parse(this.explanation.driversJson || '[]'); } catch { return []; }
  }
}