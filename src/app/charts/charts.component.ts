import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MarketService } from '../market.service';

interface PriceAlert {
  id: string;
  symbol: string;
  direction: 'above' | 'below';
  target: number;
}

@Component({
  selector: 'app-charts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page">
      <h1>📈 Crypto Charts</h1>
      <div class="controls">
        <label>Symbol:</label>
        <select [(ngModel)]="symbol" (change)="reload()">
          <option *ngFor="let s of symbols" [value]="s">{{ s }}</option>
        </select>
        <label>Interval:</label>
        <select [(ngModel)]="interval" (change)="reload()">
          <option value="1">1m</option>
          <option value="5">5m</option>
          <option value="15">15m</option>
          <option value="60">1h</option>
          <option value="D">1D</option>
        </select>
        <button type="button" (click)="reload()">Reload chart</button>
      </div>
      <div class="chart-wrap">
        <iframe [src]="widgetUrl" frameborder="0" allowtransparency="true" scrolling="no"></iframe>
      </div>
      <section class="alerts" aria-labelledby="alerts-heading">
        <div class="alerts-heading"><div><p class="eyebrow">LOCAL PRICE WATCH</p><h2 id="alerts-heading">Price alerts</h2></div><span class="current-price" *ngIf="currentPrice">{{ alertSymbol }} <span>$</span>{{ currentPrice | number:'1.2-2' }}</span></div>
        <div class="alert-form">
          <label>Asset
            <select [(ngModel)]="alertSymbol">
              <option value="BTC">BTC</option>
              <option value="ETH">ETH</option>
              <option value="SOL">SOL</option>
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
          <button class="add-alert" type="button" (click)="addAlert()" [disabled]="!targetPrice || targetPrice <= 0">Add alert</button>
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
export class ChartsComponent implements OnInit {
  private sanitizer = inject(DomSanitizer);
  private marketService = inject(MarketService);
  private destroyRef = inject(DestroyRef);
  private refreshToken = 0;
  private readonly storageKey = 'cryptopulse.price-alerts.v1';
  private currentPrices: Record<string, number> = {};
  alerts: PriceAlert[] = [];
  alertSymbol = 'BTC';
  direction: PriceAlert['direction'] = 'above';
  targetPrice: number | null = null;
  notice = '';
  symbols = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT'];
  symbol = 'BTCUSDT';
  interval = '60';

  get widgetUrl(): SafeResourceUrl {
    const url = `https://s.tradingview.com/widgetembed/?frameElementId=tv&symbol=BINANCE:${this.symbol}&interval=${this.interval}&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=fcd535&studies=[]&theme=dark&style=1&timezone=Etc/UTC&withdateranges=1&refresh=${this.refreshToken}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  get currentPrice(): number | undefined {
    return this.currentPrices[this.alertSymbol];
  }

  ngOnInit() {
    this.alerts = this.loadAlerts();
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
        typeof item?.id === 'string' && ['BTC', 'ETH', 'SOL'].includes(item.symbol) &&
        (item.direction === 'above' || item.direction === 'below') &&
        typeof item.target === 'number' && Number.isFinite(item.target) && item.target > 0);
    } catch {
      return [];
    }
  }

  private saveAlerts() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.alerts));
  }

  reload() { this.refreshToken += 1; }
}