import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { timer } from 'rxjs';
import { PriceChangeComponent, BadgeComponent } from '../shared';
import { MarketService } from '../market.service';

@Component({
  selector: 'app-markets',
  standalone: true,
  imports: [CommonModule, PriceChangeComponent, BadgeComponent],
  template: `
    <div class="page">
      <div class="head"><h1>Market-implied odds</h1><span class="live">30 SEC REFRESH</span></div>
      <p class="intro">Read-only probabilities and traded volume from Polymarket. CryptoPulse does not collect votes or place trades.</p>
      <div class="list">
        <div *ngFor="let m of markets" class="card">
          <div class="q">{{ m.event }}</div>
          <div class="bars">
            <span class="bar yes" [style.width.%]="m.yesPercent">YES {{ m.yesPercent }}%</span>
            <span class="bar no" [style.width.%]="m.noPercent">NO {{ m.noPercent }}%</span>
          </div>
          <div class="vol">Vol: {{ m.volume }}</div>
          <a class="source" [href]="m.sourceUrl" target="_blank" rel="noopener noreferrer">View market on Polymarket</a>
        </div>
        <div *ngIf="loading" class="empty">Loading markets…</div>
        <div *ngIf="error" class="error" role="alert">{{ error }} <button type="button" (click)="load()">Retry</button></div>
        <div *ngIf="!loading && !error && !markets.length" class="empty">No prediction markets are available.</div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; color: var(--text) }
    h1 { margin: 0 }
    .head { display: flex; align-items: center; gap: 12px; margin-bottom: 8px }
    .live { background: rgba(55, 114, 255, 0.2); color: var(--accent); font-size: 11px; padding: 2px 8px; border-radius: 999px; font-weight: 700 }
    .intro { color: var(--muted); margin-bottom: 16px }
    .list { display: flex; flex-direction: column; gap: 12px; max-width: 700px }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 14px }
    .q { font-weight: 600; margin-bottom: 10px }
    .bars { display: flex; height: 36px; background: var(--border); border-radius: 6px; overflow: hidden; margin-bottom: 8px }
    .bar { display: flex; align-items: center; justify-content: center; border: 0; font-size: 12px; font-weight: 700; color: var(--muted); transition: width .3s }
    .bar.yes { background: var(--up) }
    .bar.no { background: var(--down) }
    .vol { font-size: 12px; color: var(--muted); text-align: right; font-family: monospace }
    .source { display: inline-block; margin-top: 8px; color: var(--muted); font-size: 12px; text-decoration: none }
    .empty, .error { color: var(--muted); padding: 24px; text-align: center }
    .error { color: var(--down) }
    .error button { margin-left: 8px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); cursor: pointer }
  `]
})
export class MarketsComponent implements OnInit {
  private ms: MarketService = inject(MarketService);
  private destroyRef = inject(DestroyRef);
  markets: any[] = [];
  loading = false;
  error = '';
  ngOnInit() { this.load(); timer(30000, 30000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load()); }
  load() {
    this.loading = true;
    this.error = '';
    this.ms.getPredictions().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: any[]) => {
        this.markets = data;
        this.loading = false;
      },
      error: () => { this.error = 'Could not load prediction markets. Check the backend connection.'; this.loading = false; }
    });
  }
}