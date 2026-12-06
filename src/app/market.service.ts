import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subscription, timer, throwError } from 'rxjs';
import { catchError, exhaustMap, map } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface CryptoNews {
  title: string;
  link: string;
  date: string;
  source: string;
  image?: string;
}

export interface LivePrice {
  symbol: string;
  price: string;
  change: string;
  up: boolean;
  volume?: string;
}

export interface MacroStock {
  symbol: string;
  price: string;
  change: string;
  up: boolean | null;
}

export interface Sentiment {
  score: number;
  label: string;
  trend: 'up' | 'down' | 'same';
  available: boolean;
  source: string;
  updatedAt: number | null;
}

export interface PredictionMarket {
  event: string;
  yesPercent: number;
  noPercent: number;
  volume: string;
  sourceUrl: string;
}

export interface Kline {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
}

export interface TopTicker {
  symbol: string;
  price: string;
  change: string;
  up: boolean;
  volume: string;
}

interface BinanceTicker {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  quoteVolume: string;
}

interface Rss2JsonItem {
  title: string;
  link: string;
  pubDate?: string;
  author?: string;
  guid?: string;
  thumbnail?: string;
  enclosure?: { link?: string };
}

interface AlternativeMeSentimentEntry {
  value: string;
  value_classification: string;
  timestamp?: string;
}

interface AlternativeMeSentimentResponse {
  data: AlternativeMeSentimentEntry[];
}

@Injectable({
  providedIn: 'root'
})
export class MarketService {
  
  private binanceUrl = environment.binanceUrl;
  private javaUrl = environment.javaUrl; // Base Java API URL

  constructor(private http: HttpClient) {}

  // --- FEATURE A: LIVE CRYPTO (SSE with REST/direct-feed fallback) ---
  getLivePrices(): Observable<LivePrice[]> {
    return new Observable<LivePrice[]>(observer => {
      let stream: EventSource | undefined;
      let fallback: Subscription | undefined;
      let receivedStreamData = false;
      let fallbackTimer: ReturnType<typeof setTimeout> | undefined;

      const startFallback = () => {
        if (fallback || receivedStreamData) return;
        fallback = this.getPolledLivePrices().subscribe(observer);
      };

      try {
        stream = new EventSource(`${this.javaUrl}/prices/stream`);
        fallbackTimer = setTimeout(startFallback, 5000);
        stream.addEventListener('prices', (event: MessageEvent<string>) => {
          try {
            const prices = JSON.parse(event.data) as LivePrice[];
            if (!Array.isArray(prices)) throw new Error('Price stream returned an invalid payload.');
            receivedStreamData = true;
            if (fallbackTimer) clearTimeout(fallbackTimer);
            fallback?.unsubscribe();
            fallback = undefined;
            observer.next(prices);
          } catch {
            stream?.close();
            startFallback();
          }
        });
        stream.onerror = startFallback;
      } catch {
        startFallback();
      }

      return () => {
        if (fallbackTimer) clearTimeout(fallbackTimer);
        fallback?.unsubscribe();
        stream?.close();
      };
    });
  }

  private getPolledLivePrices(): Observable<LivePrice[]> {
    return timer(0, 3000).pipe(
      exhaustMap(() => this.http.get<LivePrice[]>(`${this.javaUrl}/prices`).pipe(
        catchError((backendError) => this.http.get<BinanceTicker[]>(this.binanceUrl).pipe(
          map(tickers => tickers
            .filter(ticker => ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT'].includes(ticker.symbol))
            .map(ticker => ({
              symbol: ticker.symbol.replace('USDT', ''),
              price: Number(ticker.lastPrice).toFixed(2),
              change: Number(ticker.priceChangePercent).toFixed(2),
              up: Number(ticker.priceChangePercent) >= 0,
              volume: Number(ticker.quoteVolume).toLocaleString(undefined, { maximumFractionDigits: 0 })
            }))),
          catchError(() => throwError(() => backendError))
        ))
      ))
    );
  }

  // --- FEATURE B: MACRO STOCKS (Java -> Yahoo) ---
  getMacroStocks(): Observable<MacroStock[]> {
    return this.http.get<MacroStock[]>(`${this.javaUrl}/stocks/market-summary`);
  }

  // --- FEATURE C: FEAR & GREED INDEX (Java -> Alternative.me) ---
  getSentiment(): Observable<Sentiment> {
    return this.http.get<Sentiment>(`${this.javaUrl}/stocks/sentiment`).pipe(
      catchError(backendError => this.http.get<AlternativeMeSentimentResponse>(
        'https://api.alternative.me/fng/',
        { params: { limit: '2', format: 'json' } }
      ).pipe(
        map((response): Sentiment => {
          const [current, previous] = response.data;
          if (!current) throw new Error('Public sentiment feed returned no entries.');
          const score = Number(current.value);
          const previousScore = previous ? Number(previous.value) : score;
          return {
            score,
            label: current.value_classification,
            trend: score > previousScore ? 'up' : score < previousScore ? 'down' : 'same',
            available: true,
            source: 'Alternative.me',
            updatedAt: current.timestamp ? Number(current.timestamp) * 1000 : null
          };
        }),
        catchError(() => throwError(() => backendError))
      ))
    );
  }

  // --- FEATURE D: LIVE NEWS (Java -> Cointelegraph RSS) ---
  getNews(): Observable<CryptoNews[]> {
    return this.http.get<CryptoNews[]>(`${this.javaUrl}/news`).pipe(
      catchError(backendError => this.http.get<{ status: string; items: Rss2JsonItem[] }>(
        'https://api.rss2json.com/v1/api.json',
        { params: { rss_url: 'https://cointelegraph.com/rss' } }
      ).pipe(
        map(feed => {
          if (feed.status !== 'ok') throw new Error('Public news feed conversion failed.');
          return feed.items.map(item => ({
            title: item.title,
            link: item.link,
            date: item.pubDate || '',
            source: 'Cointelegraph'
          }));
        }),
        catchError(() => throwError(() => backendError))
      ))
    );
  }

  // --- FEATURE E: READ-ONLY POLYMARKET ODDS ---
  getPredictions(): Observable<PredictionMarket[]> {
    return this.http.get<PredictionMarket[]>(`${this.javaUrl}/markets`);
  }

  // --- FEATURE F: HISTORICAL KLINES (Binance via backend) ---
  getKlines(symbol: string, interval: string, from: number, to: number): Observable<Kline[]> {
    return this.http.get<Kline[]>(`${this.javaUrl}/prices/klines`, {
      params: { symbol, interval, from: String(from), to: String(to) }
    });
  }

  // --- FEATURE G: TOP 50 TICKERS (Binance via backend) ---
  getTopTickers(limit = 50): Observable<TopTicker[]> {
    return this.http.get<TopTicker[]>(`${this.javaUrl}/prices/top`, { params: { limit: String(limit) } });
  }
}