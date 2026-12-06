import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { timer } from 'rxjs';
import { WhaleFeed, WhaleService, WhaleTransaction } from '../whale.service';
import { MarketService, CryptoNews, LivePrice, MacroStock, Sentiment, PredictionMarket } from '../market.service';
import { Web3Service } from '../web3.service';
import { PriceChangeComponent, StateMessageComponent } from '../shared';

interface MarketIndex { symbol: string; price: string; change: string; up: boolean | null; }

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, PriceChangeComponent, StateMessageComponent, CurrencyPipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  providers: [CurrencyPipe]
})
export class HomeComponent implements OnInit {
  whaleService = inject(WhaleService);
  marketService = inject(MarketService);
  web3Service = inject(Web3Service);
  private destroyRef = inject(DestroyRef);
  private currency = inject(CurrencyPipe);

  whales: WhaleTransaction[] = [];
  cryptoMarket: LivePrice[] = [];
  stockMarket: MarketIndex[] = [];
  sentiment: Sentiment = { score: 0, label: 'Loading...', trend: 'same', available: false, source: 'Alternative.me', updatedAt: null };
  newsArticles: CryptoNews[] = [];
  predictionMarkets: PredictionMarket[] = [];
  portfolio: { symbol: string; amount: number; value: number }[] = [];
  btcHistory: number[] = [];
  btcKlines: number[] = [];
  btcRange: '24H' | '7D' | '1M' = '24H';
  btcPriceNumber = 0;
  btcChange: number | null = null;
  pricesUpdatedAt: Date | null = null;

  isLoadingNews = true;
  isLoadingWhales = true;
  isLoadingSentiment = true;
  isLoadingPredict = true;
  pricesLoading = true;
  stocksLoading = true;
  pricesError = '';
  stocksError = '';
  sentimentError = '';
  whalesError = '';
  newsError = '';
  predictionsError = '';
  whalesMessage = 'Checking whale data provider…';
  user = { isConnected: false, isVerified: false, address: '', balance: '0', error: '' };

  get btcPrice(): string {
    return this.btcPriceNumber
      ? this.btcPriceNumber.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '';
  }

  get tickerItems() {
    return (this.cryptoMarket || []).slice(0, 6);
  }

  get gainersCount(): number {
    return (this.cryptoMarket || []).filter(a => Number.parseFloat(a.change) > 0).length;
  }

  get losersCount(): number {
    return (this.cryptoMarket || []).filter(a => Number.parseFloat(a.change) < 0).length;
  }

  get topGainers(): LivePrice[] {
    return [...(this.cryptoMarket || [])]
      .filter(a => Number.isFinite(Number.parseFloat(a.change)) && Number.parseFloat(a.change) > 0)
      .sort((a, b) => Number.parseFloat(b.change) - Number.parseFloat(a.change))
      .slice(0, 3);
  }

  get topLosers(): LivePrice[] {
    return [...(this.cryptoMarket || [])]
      .filter(a => Number.isFinite(Number.parseFloat(a.change)) && Number.parseFloat(a.change) < 0)
      .sort((a, b) => Number.parseFloat(a.change) - Number.parseFloat(b.change))
      .slice(0, 3);
  }

  formatPrice(price: string | number | null): string {
    const n = price == null ? NaN : Number(price);
    return Number.isFinite(n) ? this.currency.transform(n, 'USD', 'symbol', '1.2-2') ?? '' : 'Unavailable';
  }

  formatChange(change: string | number | null): { text: string; up: boolean | null } {
    if (change == null) return { text: 'Unavailable', up: null };
    const n = typeof change === 'string' ? Number.parseFloat(change) : change;
    if (!Number.isFinite(n)) return { text: 'Unavailable', up: null };
    const sign = n > 0 ? '+' : n < 0 ? '−' : '';
    return { text: `${sign}${Math.abs(n).toFixed(2)}%`, up: n >= 0 };
  }

  private chartValues(): number[] {
    return this.btcKlines.length >= 2 ? this.btcKlines : this.btcHistory;
  }

  private chartBounds(): { min: number; max: number; range: number } {
    const data = this.chartValues();
    if (!data.length) return { min: 0, max: 0, range: 1 };
    const min = Math.min(...data);
    const max = Math.max(...data);
    return { min, max: max === min ? min + 1 : max, range: Math.max(max - min, 1) };
  }

  get chartMinLabel(): string {
    const { min } = this.chartBounds();
    return this.btcPriceNumber ? this.currency.transform(min, 'USD', 'symbol', '1.0-0') ?? '' : '';
  }

  get chartMaxLabel(): string {
    const { max } = this.chartBounds();
    return this.btcPriceNumber ? this.currency.transform(max, 'USD', 'symbol', '1.0-0') ?? '' : '';
  }

  get chartLastLabel(): string {
    const data = this.chartValues();
    if (!data.length) return '';
    return this.currency.transform(data[data.length - 1], 'USD', 'symbol', '1.0-0') ?? '';
  }

  get chartUp(): boolean {
    const data = this.chartValues();
    return data.length >= 2 ? data[data.length - 1] >= data[0] : true;
  }

  get btcChartArea(): string {
    const data = this.chartValues();
    if (data.length < 2) return '';
    const { min, range } = this.chartBounds();
    const step = 100 / (data.length - 1);
    let d = '';
    data.forEach((value, index) => {
      const x = index * step;
      const y = 100 - ((value - min) / range) * 100;
      d += index === 0 ? `M ${x},${y}` : ` L ${x},${y}`;
    });
    return d + ' L 100,100 L 0,100 Z';
  }

  get btcChartLine(): string {
    const data = this.chartValues();
    if (!data.length) return '';
    const { min, range } = this.chartBounds();
    const step = 100 / (data.length - 1 || 1);
    return data.map((value, index) => {
      const x = index * step;
      const y = 100 - ((value - min) / range) * 100;
      return `${x},${y}`;
    }).join(' ');
  }

  setRange(range: '24H' | '7D' | '1M') {
    this.btcRange = range;
    this.loadBtcHistory();
  }

  private loadBtcHistory() {
    const config = {
      '24H': { interval: '15m', hours: 24 },
      '7D': { interval: '1h', hours: 24 * 7 },
      '1M': { interval: '4h', hours: 24 * 30 }
    }[this.btcRange];
    const to = Date.now();
    const from = to - config.hours * 3600 * 1000;
    this.marketService.getKlines('BTCUSDT', config.interval, from, to).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: rows => {
        this.btcKlines = (rows || [])
          .map(r => Number(r.c))
          .filter(n => Number.isFinite(n) && n > 0);
      },
      error: () => { /* keep session history as fallback */ }
    });
  }

  ngOnInit() {
    this.loadPortfolio();
    this.loadBtcHistory();
    this.marketService.getLivePrices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.cryptoMarket = data;
        this.pricesLoading = false;
        this.pricesError = '';
        this.pricesUpdatedAt = new Date();
        const bitcoin = data.find((asset: LivePrice) => asset.symbol === 'BTC');
        const price = bitcoin ? Number(bitcoin.price) : NaN;
        if (Number.isFinite(price)) {
          this.btcPriceNumber = price;
          const btc = data.find(a => a.symbol === 'BTC');
          this.btcChange = btc?.change ? Number.parseFloat(btc.change) : null;
        }
        if (Number.isFinite(price)) this.btcHistory = [...this.btcHistory, price].slice(-40);
      },
      error: () => {
        this.pricesLoading = false;
        this.pricesError = 'Crypto prices could not be loaded.';
      }
    });
    this.marketService.getMacroStocks().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: MacroStock[]) => {
        this.stockMarket = (data || []).map((s: MacroStock) => ({
          symbol: s.symbol || '',
          price: s.price || '',
          change: s.change || '',
          up: s.up === true || s.up === false ? s.up : null
        }));
        this.stocksLoading = false;
        this.stocksError = '';
      },
      error: () => { this.stocksLoading = false; this.stocksError = 'Market indices could not be loaded.'; }
    });
    this.marketService.getSentiment().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: Sentiment) => { this.sentiment = { score: data.score, label: data.label, trend: data.trend || 'same', available: data.available !== false, source: data.source || 'Alternative.me', updatedAt: data.updatedAt || null }; this.isLoadingSentiment = false; this.sentimentError = ''; },
      error: () => { this.isLoadingSentiment = false; this.sentimentError = 'Sentiment is unavailable.'; }
    });
    this.loadNews();
    timer(60000, 60000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadNews());
    this.loadPredictions();
    this.whaleService.getWhales().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (feed: WhaleFeed) => { this.whales = feed.transactions; this.whalesMessage = feed.message; this.isLoadingWhales = false; this.whalesError = ''; },
      error: () => { this.isLoadingWhales = false; this.whalesError = 'Whale activity is unavailable.'; }
    });
    this.web3Service.user$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(u => { if (u) this.user = u; });
  }

  loadPortfolio() {
    this.portfolio = [];
  }

  loadPredictions() {
    this.isLoadingPredict = true;
    this.marketService.getPredictions().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: PredictionMarket[]) => {
        this.predictionMarkets = (data || []).map((m: PredictionMarket) => ({
          event: m.event || '',
          yesPercent: Number(m.yesPercent) || 0,
          noPercent: Number(m.noPercent) || 0,
          volume: m.volume || '',
          sourceUrl: m.sourceUrl || ''
        }));
        this.isLoadingPredict = false;
        this.predictionsError = '';
      },
      error: () => { this.isLoadingPredict = false; this.predictionsError = 'Prediction markets could not be loaded.'; }
    });
  }

  loadNews() {
    this.marketService.getNews().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => { this.newsArticles = d; this.isLoadingNews = false; this.newsError = ''; },
      error: () => { this.isLoadingNews = false; this.newsError = 'News is temporarily unavailable.'; }
    });
  }

  connectWallet() { this.web3Service.connectWallet(); }
}
