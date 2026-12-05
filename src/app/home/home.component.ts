import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { timer } from 'rxjs';
import { WhaleFeed, WhaleService, WhaleTransaction } from '../whale.service';
import { MarketService, CryptoNews, LivePrice } from '../market.service';
import { Web3Service } from '../web3.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
  whaleService = inject(WhaleService);
  marketService = inject(MarketService);
  web3Service = inject(Web3Service);
  private destroyRef = inject(DestroyRef);

  whales: WhaleTransaction[] = [];
  cryptoMarket: any[] = [];
  stockMarket: any[] = [];
  sentiment = { score: 0, label: 'Loading...', trend: 'same', available: false, source: 'Alternative.me', updatedAt: null as number | null };
  newsArticles: CryptoNews[] = [];
  predictionMarkets: any[] = [];
  portfolio: any[] = [];
  btcHistory: number[] = [];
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
  whalesMessage = 'Checking whale data provider…';
  newsError = '';
  predictionsError = '';

  user = { isConnected: false, address: '', balance: '0' };
  get btcChartPoints(): string {
    if (this.btcHistory.length < 2) return '';
    const min = Math.min(...this.btcHistory);
    const max = Math.max(...this.btcHistory);
    const spread = max - min || 1;
    return this.btcHistory.map((price, index) => {
      const x = (index / (this.btcHistory.length - 1)) * 640;
      const y = 150 - ((price - min) / spread) * 125;
      return `${x},${y}`;
    }).join(' ');
  }

  get btcPrice(): string {
    const bitcoin = this.cryptoMarket.find(asset => asset.symbol === 'BTC');
    return bitcoin && Number.isFinite(Number(bitcoin.price)) ? Number(bitcoin.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
  }

  ngOnInit() {
    this.loadPortfolio();
    this.marketService.getLivePrices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.cryptoMarket = data;
        this.pricesLoading = false;
        this.pricesError = '';
        this.pricesUpdatedAt = new Date();
        const bitcoin = data.find((asset: LivePrice) => asset.symbol === 'BTC');
        const price = bitcoin ? Number(bitcoin.price) : NaN;
        if (Number.isFinite(price)) this.btcHistory = [...this.btcHistory, price].slice(-40);
      },
      error: () => {
        this.pricesLoading = false;
        this.pricesError = 'Crypto prices could not be loaded. Check the backend connection.';
      }
    });
    this.marketService.getMacroStocks().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => { this.stockMarket = data; this.stocksLoading = false; this.stocksError = ''; },
      error: () => { this.stocksLoading = false; this.stocksError = 'Market indices could not be loaded.'; }
    });
    this.marketService.getSentiment().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: any) => { this.sentiment = { score: data.score, label: data.label, trend: data.trend || 'same', available: data.available !== false, source: data.source || 'Alternative.me', updatedAt: data.updatedAt || null }; this.isLoadingSentiment = false; this.sentimentError = ''; },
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
      next: (data: any[]) => {
        this.predictionMarkets = data;
        this.isLoadingPredict = false;
        this.predictionsError = '';
      },
      error: () => { this.isLoadingPredict = false; this.predictionsError = 'Prediction markets could not be loaded.'; }
    });
  }

  loadNews() {
    this.marketService.getNews().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => { this.newsArticles = d; this.isLoadingNews = false; this.newsError = ''; },
      error: () => { this.isLoadingNews = false; this.newsError = 'News is temporarily unavailable. Check the backend connection.'; }
    });
  }

  connectWallet() { this.web3Service.connectWallet(); }
}