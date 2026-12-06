import { Component, DestroyRef, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Chart, registerables } from 'chart.js';
import { MarketService } from '../market.service';

Chart.register(...registerables);

interface PriceAlert {
  id: string;
  symbol: string;
  direction: 'above' | 'below';
  target: number;
}

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT'];
const INTERVALS = [
  { label: '1m', value: '1m', minutes: 1 },
  { label: '5m', value: '5m', minutes: 5 },
  { label: '15m', value: '15m', minutes: 15 },
  { label: '1h', value: '1h', minutes: 60 },
  { label: '4h', value: '4h', minutes: 240 },
  { label: '1D', value: '1d', minutes: 1440 },
];

@Component({
  selector: 'app-charts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page">
      <div class="head">
        <div>
          <h1>Crypto Charts</h1>
          <p class="intro">Historical candlestick data from Binance klines via the backend API.</p>
        </div>
      </div>
      <div class="controls">
        <div class="segmented">
          <button *ngFor="let s of symbols" [class.active]="symbol === s" (click)="setSymbol(s)">{{ s.replace('USDT', '') }}</button>
        </div>
        <div class="segmented">
          <button *ngFor="let i of intervals" [class.active]="interval === i.value" (click)="setInterval(i.value)">{{ i.label }}</button>
        </div>
      </div>
      <div class="chart-card">
        <div class="chart-card-header">
          <h2>{{ chartSymbol }} / USDT</h2>
          <span class="current-price" *ngIf="currentPrice">{{ currentPrice | number:'1.2-2' }}</span>
        </div>
        <div class="chart-card-body">
          <canvas #chartCanvas></canvas>
        </div>
      </div>
      <section class="alerts" aria-labelledby="alerts-heading">
        <div class="alerts-heading"><div><p class="kicker">LOCAL PRICE WATCH</p><h2 id="alerts-heading">Price alerts</h2></div></div>
        <div class="alert-form">
          <label>Asset
            <select [(ngModel)]="alertSymbol">
              <option *ngFor="let s of symbols" [value]="s">{{ s.replace('USDT', '') }}</option>
            </select>
          </label>
          <fieldset>
            <legend>Trigger</legend>
            <div class="direction-control">
              <button type="button" [class.selected]="direction === 'above'" [attr.aria-pressed]="direction === 'above'" (click)="direction = 'above'">Above</button>
              <button type="button" [class.selected]="direction === 'below'" [attr.aria-pressed]="direction === 'below'" (click)="direction = 'below'">Below</button>
            </div>
          </fieldset>
          <label>Target price (USD)
            <input type="number" min="0.01" step="any" [(ngModel)]="targetPrice" placeholder="e.g. 75000">
          </label>
          <button class="add-alert btn-primary" type="button" (click)="addAlert()" [disabled]="!targetPrice || targetPrice <= 0">Add alert</button>
        </div>
        <p class="alert-note" *ngIf="notice">{{ notice }}</p>
        <p class="alert-note">Alerts stay in this browser and are checked while this page is open. Notifications require browser permission.</p>
        <ul class="alert-list" *ngIf="alerts.length">
          <li *ngFor="let alert of alerts">
            <span>{{ alert.symbol }} {{ alert.direction }} <span>$</span>{{ alert.target | number:'1.2-2' }}</span>
            <button type="button" (click)="removeAlert(alert.id)" [attr.aria-label]="'Remove ' + alert.symbol + ' alert'" title="Remove alert">×</button>
          </li>
        </ul>
        <p class="alert-empty" *ngIf="!alerts.length">No active alerts.</p>
      </section>
    </div>
  `,
  styleUrl: './charts.component.scss'
})
export class ChartsComponent implements OnInit, OnDestroy {
  private marketService = inject(MarketService);
  private destroyRef = inject(DestroyRef);
  private refreshToken = 0;
  private readonly storageKey = 'cryptopulse.price-alerts.v1';
  private currentPrices: Record<string, number> = {};
  private chartInstance: Chart | null = null;
  alerts: PriceAlert[] = [];
  alertSymbol = 'BTCUSDT';
  direction: PriceAlert['direction'] = 'above';
  targetPrice: number | null = null;
  notice = '';
  symbols = SYMBOLS;
  intervals = INTERVALS;
  symbol = 'BTCUSDT';
  interval = '1h';

  get chartSymbol(): string { return this.symbol.replace('USDT', ''); }
  get currentPrice(): number | undefined { return this.currentPrices[this.chartSymbol]; }

  ngOnInit() {
    this.alerts = this.loadAlerts();
    this.loadHistory();
    this.marketService.getLivePrices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: prices => {
        this.currentPrices = Object.fromEntries(prices
          .map(price => [price.symbol, Number(price.price)] as const)
          .filter(([, value]) => Number.isFinite(value) && value > 0));
        this.checkAlerts();
      },
      error: () => this.notice = 'Live prices are unavailable. Alerts are paused until the feed recovers.'
    });
  }

  ngOnDestroy() {
    this.chartInstance?.destroy();
  }

  setSymbol(s: string) { this.symbol = s; this.refreshToken += 1; this.loadHistory(); }
  setInterval(v: string) { this.interval = v; this.refreshToken += 1; this.loadHistory(); }

  private async loadHistory() {
    try {
      const minutes = this.intervals.find(i => i.value === this.interval)?.minutes ?? 60;
      const limit = 300;
      const from = Date.now() - minutes * limit * 60 * 1000;
      const to = Date.now();
      const data = await this.marketService.getKlines(this.symbol, this.interval, from, to).toPromise();
      this.renderChart(data ?? []);
    } catch {
      this.notice = 'Chart history is unavailable.';
    }
  }

  private renderChart(candles: Array<{ t: number; o: number; h: number; l: number; c: number }>) {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    this.chartInstance?.destroy();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const labels = candles.map(c => new Date(c.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    const closes = candles.map(c => c.c);
    this.chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: `${this.chartSymbol} price`,
          data: closes,
          borderColor: '#3772ff',
          backgroundColor: 'rgba(55, 114, 255, .12)',
          fill: true,
          tension: 0.2,
          pointRadius: 0,
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
        scales: {
          x: { display: true, ticks: { color: '#8b97a8', maxTicksLimit: 8 }, grid: { color: 'rgba(255,255,255,.05)' } },
          y: { display: true, ticks: { color: '#8b97a8', callback: v => '$' + Number(v).toLocaleString() }, grid: { color: 'rgba(255,255,255,.05)' } }
        }
      }
    });
  }

  addAlert() {
    if (!this.targetPrice || this.targetPrice <= 0) return;
    this.alerts = [...this.alerts, {
      id: `${Date.now()}-${this.alerts.length}`,
      symbol: this.alertSymbol,
      direction: this.direction,
      target: this.targetPrice
    }];
    this.targetPrice = null;
    this.saveAlerts();
    this.notice = 'Alert added.';
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }

  removeAlert(id: string) {
    this.alerts = this.alerts.filter(alert => alert.id !== id);
    this.saveAlerts();
  }

  private checkAlerts() {
    const triggered = this.alerts.filter(alert => {
      const current = this.currentPrices[alert.symbol];
      return current !== undefined && (alert.direction === 'above' ? current >= alert.target : current <= alert.target);
    });
    if (!triggered.length) return;
    for (const alert of triggered) {
      const current = this.currentPrices[alert.symbol];
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(`${alert.symbol} price alert`, { body: `Price reached $${current.toLocaleString('en-US', { maximumFractionDigits: 2 })}.` });
      }
    }
    const triggeredIds = new Set(triggered.map(alert => alert.id));
    this.alerts = this.alerts.filter(alert => !triggeredIds.has(alert.id));
    this.saveAlerts();
    this.notice = `${triggered.length} price alert${triggered.length === 1 ? '' : 's'} triggered.`;
  }

  private loadAlerts(): PriceAlert[] {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(this.storageKey) || '[]');
      if (!Array.isArray(stored)) return [];
      return stored.filter((item): item is PriceAlert =>
        typeof item?.id === 'string' && SYMBOLS.includes(item.symbol) &&
        (item.direction === 'above' || item.direction === 'below') &&
        typeof item.target === 'number' && Number.isFinite(item.target) && item.target > 0);
    } catch { return []; }
  }

  private saveAlerts() { localStorage.setItem(this.storageKey, JSON.stringify(this.alerts)); }
}
