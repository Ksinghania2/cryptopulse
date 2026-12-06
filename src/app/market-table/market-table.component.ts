import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { timer } from 'rxjs';
import { MarketService, TopTicker } from '../market.service';
import { WatchlistService } from '../watchlist.service';
import { StateMessageComponent } from '../shared';

interface TopAsset {
  symbol: string;
  price: string;
  change: string;
  up: boolean;
  volume: string;
  flash?: boolean;
}

type SortKey = 'volume' | 'change' | 'price' | 'symbol';

@Component({
  selector: 'app-market-table',
  standalone: true,
  imports: [CommonModule, FormsModule, StateMessageComponent, CurrencyPipe],
  templateUrl: './market-table.component.html',
  styleUrl: './market-table.component.scss',
  providers: [CurrencyPipe]
})
export class MarketTableComponent implements OnInit {
  private marketService = inject(MarketService);
  private watchlist = inject(WatchlistService);
  private destroyRef = inject(DestroyRef);
  private currency = inject(CurrencyPipe);

  assets: TopAsset[] = [];
  q = '';
  sortKey: SortKey = 'volume';
  watchOnly = false;
  loading = true;
  error = '';

  ngOnInit() {
    this.load();
    timer(30000, 30000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }

  load() {
    this.loading = true;
    this.marketService.getTopTickers(50).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: TopTicker[]) => {
        const prev = new Map(this.assets.map(a => [a.symbol, a.price]));
        this.assets = (data || []).map((d: TopTicker) => ({
          symbol: d.symbol || '',
          price: d.price || '',
          change: d.change || '',
          up: d.up === true,
          volume: d.volume || '',
          flash: prev.has(d.symbol) && prev.get(d.symbol) !== d.price
        }));
        this.loading = false;
        this.error = '';
      },
      error: () => { this.loading = false; this.error = 'Could not load market data.'; }
    });
  }

  get watchlistCount(): number { return this.watchlist.value.length; }

  get filtered(): TopAsset[] {
    const q = this.q.toLowerCase();
    let rows = this.assets.filter(a => !q || a.symbol.toLowerCase().includes(q));
    if (this.watchOnly) rows = rows.filter(a => this.watchlist.has(a.symbol));
    const sorted = [...rows];
    switch (this.sortKey) {
      case 'price': sorted.sort((a, b) => Number(b.price) - Number(a.price)); break;
      case 'change': sorted.sort((a, b) => Number(b.change) - Number(a.change)); break;
      case 'symbol': sorted.sort((a, b) => a.symbol.localeCompare(b.symbol)); break;
      default: sorted.sort((a, b) => Number(b.volume) - Number(a.volume));
    }
    return sorted;
  }

  setSort(key: SortKey) { this.sortKey = key; }
  toggleWatchOnly() { this.watchOnly = !this.watchOnly; }
  isWatched(symbol: string): boolean { return this.watchlist.has(symbol); }
  toggleWatch(symbol: string) { this.watchlist.toggle(symbol); }

  formatPrice(price: string): string {
    const n = Number(price);
    return Number.isFinite(n) ? this.currency.transform(n, 'USD', 'symbol', '1.2-2') ?? '' : '—';
  }

  formatChange(change: string): string {
    const n = Number.parseFloat(change);
    if (!Number.isFinite(n)) return '—';
    return `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)}%`;
  }

  formatVolume(volume: string): string {
    const n = Number(volume);
    if (!Number.isFinite(n)) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toFixed(0);
  }

  logoColor(symbol: string): string {
    const colors = ['#3772ff', '#83d2a0', '#ed8d82', '#bd9cf2', '#f0a66f', '#5b8cff', '#8ed3a0'];
    let hash = 0;
    for (let i = 0; i < symbol.length; i++) hash = symbol.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }
}