import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MarketService } from '../market.service';
import { WhaleFeed, WhaleService } from '../whale.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-ai-insights',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page">
      <h1>Market factors</h1>
      <p class="intro">Provider observations only. CryptoPulse does not generate a forecast, trading signal, or confidence score.</p>
      <div class="factors">
        <div class="factor"><span>Fear & Greed · Alternative.me</span><span>{{ sentimentAvailable ? sentimentLabel + ' (' + sentimentScore + ')' : 'Unavailable' }}</span></div>
        <div class="factor"><span>BTC 24h · Binance</span><span>{{ btcChange }}</span></div>
        <div class="factor"><span>Whale Alert feed</span><span>{{ whaleMessage }}</span></div>
      </div>
      <div class="note">These are third-party observations, not personalized advice. Check provider timestamps and methodology before drawing conclusions.</div>
    </div>
  `,
  styles: [`.page{padding:24px;color:#eaecef}h1{margin:0 0 8px}.intro{color:#a7afa6;margin-bottom:16px}.factors{display:flex;flex-direction:column;gap:8px;margin-bottom:16px;max-width:760px}.factor{display:flex;justify-content:space-between;gap:18px;background:#151a21;padding:12px 16px;border-radius:8px;border:1px solid #2b3139}.factor span:last-child{text-align:right}.note{color:#a7afa6;font-size:12px;max-width:760px}`]
})
export class AiInsightsComponent implements OnInit {
  private ms = inject(MarketService);
  private ws = inject(WhaleService);
  private destroyRef = inject(DestroyRef);
  sentimentLabel = 'Loading';
  sentimentScore = 0;
  sentimentAvailable = false;
  btcChange = 'Waiting for price data';
  whaleMessage = 'Checking provider status';

  ngOnInit() {
    this.ms.getSentiment().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: any) => {
        this.sentimentAvailable = data.available !== false;
        this.sentimentScore = data.score;
        this.sentimentLabel = data.label;
      },
      error: () => { this.sentimentAvailable = false; this.sentimentLabel = 'Unavailable'; }
    });
    this.ms.getLivePrices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (prices: any[]) => {
        const bitcoin = prices.find(price => price.symbol === 'BTC');
        this.btcChange = bitcoin ? `${bitcoin.change}%` : 'Unavailable';
      },
      error: () => this.btcChange = 'Unavailable'
    });
    this.ws.getWhales().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (feed: WhaleFeed) => this.whaleMessage = feed.message,
      error: () => this.whaleMessage = 'Unavailable'
    });
  }
}