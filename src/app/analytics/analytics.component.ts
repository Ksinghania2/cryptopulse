import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MarketService, LivePrice } from '../market.service';

interface Correlation {
  correlation: number | string | null;
  interpretation: string;
  samples: number;
  status: string;
}

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analytics.component.html',
  styleUrl: './analytics.component.scss'
})
export class AnalyticsComponent implements OnInit {
  private marketService = inject(MarketService);
  private destroyRef = inject(DestroyRef);
  corr: Correlation | null = null;
  loading = true;
  error = '';
  private btcHistory: number[] = [];
  private ethHistory: number[] = [];

  ngOnInit() {
    this.marketService.getLivePrices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (prices: LivePrice[]) => {
        const btc = Number(prices.find(price => price.symbol === 'BTC')?.price);
        const eth = Number(prices.find(price => price.symbol === 'ETH')?.price);
        if (Number.isFinite(btc) && btc > 0 && Number.isFinite(eth) && eth > 0) {
          this.btcHistory.push(btc);
          this.ethHistory.push(eth);
          this.btcHistory = this.btcHistory.slice(-60);
          this.ethHistory = this.ethHistory.slice(-60);
          this.load();
        }
        this.error = '';
      },
      error: () => { this.error = 'Live prices are unavailable. Analytics need market price data.'; this.loading = false; }
    });
  }

  load() {
    const sampleCount = Math.min(this.btcHistory.length, this.ethHistory.length);
    if (sampleCount < 5) {
      this.corr = { correlation: '—', interpretation: 'Collecting live prices', samples: sampleCount, status: 'At least 5 samples required' };
      this.loading = false;
      return;
    }
    const btcReturns = this.returns(this.btcHistory);
    const ethReturns = this.returns(this.ethHistory);
    const correlation = this.pearson(btcReturns, ethReturns);
    this.corr = {
      correlation: Number.isFinite(correlation) ? correlation.toFixed(3) : null,
      interpretation: Math.abs(correlation) > 0.7 ? 'strong relationship' : Math.abs(correlation) > 0.3 ? 'moderate relationship' : 'weak relationship',
      samples: btcReturns.length,
      status: 'Calculated from recent live price changes'
    };
    this.loading = false;
  }

  private returns(prices: number[]): number[] {
    return prices.slice(1).map((price, index) => (price - prices[index]) / prices[index]);
  }

  private pearson(x: number[], y: number[]): number {
    const count = Math.min(x.length, y.length);
    const meanX = x.slice(-count).reduce((sum, value) => sum + value, 0) / count;
    const meanY = y.slice(-count).reduce((sum, value) => sum + value, 0) / count;
    let numerator = 0;
    let sumX = 0;
    let sumY = 0;
    for (let index = 0; index < count; index++) {
      const differenceX = x[x.length - count + index] - meanX;
      const differenceY = y[y.length - count + index] - meanY;
      numerator += differenceX * differenceY;
      sumX += differenceX * differenceX;
      sumY += differenceY * differenceY;
    }
    return sumX === 0 || sumY === 0 ? 0 : numerator / Math.sqrt(sumX * sumY);
  }
}
