import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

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
    </div>
  `,
  styles: [`
    .page { padding: 24px; color: #eaecef; }
    h1 { margin: 0 0 16px; }
    .controls { display: flex; gap: 16px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
    select, button { background: #151a21; color: #eaecef; border: 1px solid #2b3139; padding: 6px 10px; border-radius: 6px; }
    button { cursor: pointer; }
    .chart-wrap { height: 70vh; border: 1px solid #2b3139; border-radius: 12px; overflow: hidden; }
    .chart-wrap iframe { width: 100%; height: 100%; border: 0; }
  `]
})
export class ChartsComponent {
  private sanitizer = inject(DomSanitizer);
  private refreshToken = 0;
  symbols = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT'];
  symbol = 'BTCUSDT';
  interval = '60';

  get widgetUrl(): SafeResourceUrl {
    const url = `https://s.tradingview.com/widgetembed/?frameElementId=tv&symbol=BINANCE:${this.symbol}&interval=${this.interval}&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=fcd535&studies=[]&theme=dark&style=1&timezone=Etc/UTC&withdateranges=1&refresh=${this.refreshToken}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  reload() { this.refreshToken += 1; }
}