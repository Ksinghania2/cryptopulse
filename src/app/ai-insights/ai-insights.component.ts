import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MarketService, LivePrice } from '../market.service';
import { WhaleFeed, WhaleService } from '../whale.service';
import { StateMessageComponent } from '../shared';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-ai-insights',
  standalone: true,
  imports: [CommonModule, StateMessageComponent],
  templateUrl: './ai-insights.component.html',
  styleUrl: './ai-insights.component.scss'
})
export class AiInsightsComponent implements OnInit {
  private ms = inject(MarketService);
  private ws = inject(WhaleService);
  private destroyRef = inject(DestroyRef);
  sentimentLabel = 'Loading';
  sentimentScore = 0;
  sentimentAvailable = false;
  btcChange = 'Waiting for price data';
  btcChangeValue = 0;
  whaleMessage = 'Checking provider status';
  loading = true;
  error = '';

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
      next: (prices: LivePrice[]) => {
        const bitcoin = prices.find(price => price.symbol === 'BTC');
        this.btcChange = bitcoin ? `${bitcoin.change}%` : 'Unavailable';
        this.btcChangeValue = bitcoin ? Number.parseFloat(bitcoin.change) : 0;
      },
      error: () => this.btcChange = 'Unavailable'
    });
    this.ws.getWhales().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (feed: WhaleFeed) => this.whaleMessage = feed.message,
      error: () => this.whaleMessage = 'Unavailable'
    });
  }
}
