import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { timer } from 'rxjs';
import { WhaleService, WhaleTransaction } from '../whale.service';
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
  sentiment = { score: 0, label: 'Loading...', trend: 'same' };
  newsArticles: CryptoNews[] = [];
  predictionMarkets: any[] = [];
  trending: any[] = [];
  portfolio: any[] = [];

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
  voteError = '';

  private readonly trendingSymbols = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA'];

  user = { isConnected: false, address: '', balance: '0', repPoints: 0 };

  categories = [
    { icon: '📊', name: 'Market Analysis', desc: 'Live prices, charts, macro indicators' },
    { icon: '⚖️', name: 'Regulatory Updates', desc: 'SEC, ETF, global crypto policy news' },
    { icon: '⛓️', name: 'Blockchain Dev', desc: 'Protocol upgrades, forks, developer activity' },
    { icon: '🪙', name: 'Token News', desc: 'New listings, airdrops, token launches' },
    { icon: '🏦', name: 'Institutional', desc: 'ETFs, hedge funds, corporate adoption' },
    { icon: '🛡️', name: 'Security & Fraud', desc: 'Hacks, scams, exploits, security alerts' },
    { icon: '🌐', name: 'DeFi & Web3', desc: 'DeFi, NFTs, DAOs, Web3 projects' },
    { icon: '⛏️', name: 'Mining', desc: 'Hashrate, mining pools, hardware news' },
  ];

  selectedCategory = 'Market Analysis';
  activeRightTab = 'whales';

  private categoryKeywords: Record<string, string[]> = {
    'Market Analysis': [],
    'Regulatory Updates': ['regulation', 'sec', 'etf', 'law', 'policy', 'court', 'ban'],
    'Blockchain Dev': ['blockchain', 'developer', 'protocol', 'upgrade', 'fork'],
    'Token News': ['token', 'coin', 'airdrop'],
    'Institutional': ['institutional', 'etf', 'fund', 'bank'],
    'Security & Fraud': ['hack', 'scam', 'fraud', 'security', 'exploit'],
    'DeFi & Web3': ['defi', 'web3', 'nft', 'dao'],
    'Mining': ['mining', 'miner', 'hashrate']
  };

  get filteredNews(): CryptoNews[] {
    const kw = this.categoryKeywords[this.selectedCategory] || [];
    if (!kw.length) return this.newsArticles;
    return this.newsArticles.filter(a => {
      const t = (a.title + ' ' + a.source).toLowerCase();
      return kw.some(k => t.includes(k));
    });
  }

  get totalValue() { return this.portfolio.reduce((s, a) => s + parseFloat(a.value.replace(/[$,]/g, '')), 0); }

  ngOnInit() {
    this.loadTrending();
    this.loadPortfolio();
    // Load crypto prices
    this.marketService.getLivePrices().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.cryptoMarket = data;
        this.pricesLoading = false;
        this.pricesError = '';
        this.trending = data.filter((asset: LivePrice) => this.trendingSymbols.includes(asset.symbol)).slice(0, 6);
      },
      error: () => {
        this.pricesLoading = false;
        this.pricesError = 'Crypto prices could not be loaded. Check the backend connection.';
      }
    });
    // Load macro stocks
    this.marketService.getMacroStocks().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => { this.stockMarket = data; this.stocksLoading = false; this.stocksError = ''; },
      error: () => { this.stocksLoading = false; this.stocksError = 'Market indices could not be loaded.'; }
    });
    // Load sentiment
    this.marketService.getSentiment().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: any) => { this.sentiment = { score: data.score, label: data.label, trend: data.trend || 'same' }; this.isLoadingSentiment = false; this.sentimentError = ''; },
      error: () => { this.isLoadingSentiment = false; this.sentimentError = 'Sentiment is unavailable.'; }
    });
    // Load news with error handling
    this.loadNews();
    // Refresh news every minute
    timer(60000, 60000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadNews());
    this.loadPredictions();
    // Load whale transactions
    this.whaleService.getWhales().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => { this.whales = data; this.isLoadingWhales = false; this.whalesError = ''; },
      error: () => { this.isLoadingWhales = false; this.whalesError = 'Whale activity is unavailable.'; }
    });
    // Web3 connection status
    this.web3Service.user$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(u => { if (u) this.user = u; });
  }

  loadTrending() {
    this.trending = [];
  }

  loadPortfolio() {
    this.portfolio = [];
  }

  loadPredictions() {
    this.isLoadingPredict = true;
    this.marketService.getPredictions().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: any[]) => {
        this.predictionMarkets = data.map(m => this.formatMarket(m));
        this.isLoadingPredict = false;
        this.predictionsError = '';
      },
      error: () => { this.isLoadingPredict = false; this.predictionsError = 'Prediction markets could not be loaded.'; }
    });
  }

  submitVote(marketId: string, isYes: boolean) {
    this.voteError = '';
    this.marketService.vote(marketId, isYes ? 'YES' : 'NO').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (u: any) => {
        const i = this.predictionMarkets.findIndex(m => m.id === u.id);
        if (i !== -1) this.predictionMarkets[i] = this.formatMarket(u);
      },
      error: () => { this.voteError = 'Vote could not be saved. Check the backend connection.'; }
    });
  }

  loadNews() {
    this.marketService.getNews().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => { this.newsArticles = d; this.isLoadingNews = false; this.newsError = ''; },
      error: () => { this.isLoadingNews = false; this.newsError = 'News is temporarily unavailable. Check the backend connection.'; }
    });
  }

  private formatMarket(m: any) {
    const t = m.yesVotes + m.noVotes;
    const y = t === 0 ? 50 : Math.round((m.yesVotes / t) * 100);
    return { ...m, yesPercent: y, noPercent: 100 - y };
  }

  connectWallet() { this.web3Service.connectWallet(); }
  selectCategory(name: string) { this.selectedCategory = name; }
}