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
      <div class="head"><h1>Observed Market Relationships</h1><button type="button" (click)="load()">Refresh</button></div>
      <p class="context">BTC/ETH correlation uses recent browser-session returns sampled every 3 seconds. It is descriptive, not predictive or causal.</p>
      <p *ngIf="error" class="error" role="alert">{{ error }}</p>
      <div class="grid">
        <div class="card">
          <h3>BTC ↔ ETH Correlation</h3>
          <div class="big">{{ corr?.correlation ?? 'Collecting data' }}</div>
          <div class="sub">{{ corr?.interpretation || corr?.status }} · {{ corr?.samples ?? 0 }} paired returns</div>
        </div>
      </div>
    </div>
  `,
  styles: [`.page{padding:24px;color:#eaecef}.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}h1{margin:0}.head button{border:1px solid #64572b;border-radius:8px;background:#282719;color:#fcd535;padding:8px 13px;cursor:pointer}.context{max-width:760px;color:#a7afa6;font-size:13px;line-height:1.55}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}.card{background:#151a21;border:1px solid #2b3139;border-radius:8px;padding:20px}.card h3{margin:0 0 12px;color:#b1b8ae;font-size:13px;text-transform:uppercase}.big{font-size:30px;font-weight:700;margin:8px 0}.sub{font-size:13px;color:#a7afa6;margin-top:4px}.error{color:#f19aa4;padding:12px 0}`]
})
export class AnalyticsComponent implements OnInit {
  private destroyRef = inject(DestroyRef);
  private marketService = inject(MarketService);
  corr: any = null;
  loading = true;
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