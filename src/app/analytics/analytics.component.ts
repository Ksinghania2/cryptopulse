import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MarketService } from '../market.service';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page">
      <div class="head"><h1>📊 Market Analytics</h1><button type="button" (click)="load()">Refresh</button></div>
      <p *ngIf="error" class="error" role="alert">{{ error }}</p>
      <div class="grid">
        <div class="card">
          <h3>BTC ↔ ETH Correlation</h3>
          <div class="big">{{ corr?.correlation ?? '...' }}</div>
          <div class="sub">{{ corr?.interpretation }} · {{ corr?.samples }} samples</div>
          <div class="sub">{{ corr?.status }}</div>
        </div>
        <div class="card">
          <h3>BTC Price Forecast</h3>
          <div class="big">{{ forecast?.forecast ?? '...' }}</div>
          <div class="sub">Current: {{ forecast?.current }} · slope: {{ forecast?.slope }}</div>
          <div class="sub">Horizon: {{ forecast?.horizonSteps }} steps</div>
          <div class="note">{{ forecast?.status }}</div>
        </div>
      </div>
    </div>
  `,
  styles: [`.page{padding:24px;color:#eaecef}.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}h1{margin:0}.head button{border:1px solid #64572b;border-radius:8px;background:#282719;color:#fcd535;padding:8px 13px;cursor:pointer}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}.card{background:#151a21;border:1px solid #2b3139;border-radius:12px;padding:20px}.card h3{margin:0 0 12px;color:#848e9c;font-size:13px;text-transform:uppercase}.big{font-size:36px;font-weight:800;margin:8px 0}.sub{font-size:13px;color:#848e9c;margin-top:4px}.note{font-size:11px;color:#848e9c;font-style:italic;margin-top:8px}.error{color:#f19aa4;padding:12px 0}`]
})
export class AnalyticsComponent implements OnInit {
  private destroyRef = inject(DestroyRef);
  private marketService = inject(MarketService);
  corr: any = null;
  forecast: any = null;
  error = '';
  private btcHistory: number[] = [];
  private ethHistory: number[] = [];

  ngOnInit() {
    this.marketService.getLivePrices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (prices) => {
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
      error: () => this.error = 'Live prices are unavailable. Analytics need market price data.'
    });
  }

  load() {
    const sampleCount = Math.min(this.btcHistory.length, this.ethHistory.length);
    if (sampleCount < 5) {
      this.corr = { correlation: '—', interpretation: 'Collecting live prices', samples: sampleCount, status: 'At least 5 samples required' };
      this.forecast = {
        forecast: this.btcHistory.at(-1) ?? '—',
        current: this.btcHistory.at(-1) ?? '—',
        slope: '—',
        horizonSteps: 5,
        status: 'Collecting BTC price samples for a short-term trend estimate.'
      };
      return;
    }

    const btcReturns = this.returns(this.btcHistory);
    const ethReturns = this.returns(this.ethHistory);
    const correlation = this.pearson(btcReturns, ethReturns);
    this.corr = {
      correlation: correlation.toFixed(3),
      interpretation: Math.abs(correlation) > 0.7 ? 'strong relationship' : Math.abs(correlation) > 0.3 ? 'moderate relationship' : 'weak relationship',
      samples: btcReturns.length,
      status: 'Calculated from recent live price changes'
    };

    const prices = this.btcHistory;
    const slope = this.linearSlope(prices);
    const current = prices[prices.length - 1];
    this.forecast = {
      current: current.toFixed(2),
      forecast: Math.max(0, current + slope * 5).toFixed(2),
      slope: slope.toFixed(4),
      horizonSteps: 5,
      status: 'Illustrative linear trend only; not a predictive investment model.'
    };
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

  private linearSlope(prices: number[]): number {
    const count = prices.length;
    const meanX = (count - 1) / 2;
    const meanY = prices.reduce((sum, price) => sum + price, 0) / count;
    let numerator = 0;
    let denominator = 0;
    prices.forEach((price, index) => {
      numerator += (index - meanX) * (price - meanY);
      denominator += (index - meanX) ** 2;
    });
    return denominator === 0 ? 0 : numerator / denominator;
  }
}