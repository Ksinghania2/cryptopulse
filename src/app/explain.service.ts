import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { Web3Service } from './web3.service';

export interface Move {
  id: number;
  symbol: string;
  window: string;
  startTs: number;
  endTs: number;
  pctChange: number;
  zScore: number;
  volumeMultiple: number;
  detectedAt: number;
}

export interface Evidence {
  id: string;
  ts: number;
  type: string;
  source: string;
  title: string;
  url: string;
  score: number;
}

export interface Explanation {
  id: number;
  moveId: number;
  headline: string;
  simpleText: string;
  proText: string;
  driversJson: string;
  confidence: string;
  model: string;
  createdAt: number;
  evidenceIds: string;
}

export interface ExplanationResponse {
  status: 'move' | 'calm';
  symbol?: string;
  message?: string;
  move?: Move;
  explanation?: Explanation;
  evidence?: Evidence[];
}

export interface BriefingItem {
  symbol: string;
  status?: string;
  move?: Move;
  headline?: string;
  simple?: string;
}

export interface BriefingResponse {
  items: BriefingItem[];
  generatedAt: number;
}

export interface Candle {
  id: number;
  symbol: string;
  ts: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TimelineResponse {
  candles: Candle[];
  evidence: Evidence[];
}

@Injectable({ providedIn: 'root' })
export class ExplainService {
  private http = inject(HttpClient);
  private web3 = inject(Web3Service);
  private base = environment.javaUrl;

  private authHeaders(): HttpHeaders {
    const token = this.web3.getAuthToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  getExplanation(symbol: string): Observable<ExplanationResponse> {
    return this.http.get<ExplanationResponse>(`${this.base}/coins/${symbol}/explanation`);
  }

  getBriefing(coins = 'BTC,ETH,SOL'): Observable<BriefingResponse> {
    return this.http.get<BriefingResponse>(`${this.base}/briefing/today`, { params: { coins } });
  }

  getMoves(symbol: string, limit = 20): Observable<Move[]> {
    return this.http.get<Move[]>(`${this.base}/coins/${symbol}/moves`, { params: { limit: String(limit) } });
  }

  getTimeline(symbol: string): Observable<TimelineResponse> {
    return this.http.get<TimelineResponse>(`${this.base}/coins/${symbol}/timeline`);
  }

  subscribe(payload: { channel: string; address: string; sendHour: number; timezone: string }): Observable<any> {
    return this.http.post(`${this.base}/briefing/subscribe`, payload, { headers: this.authHeaders() });
  }

  unsubscribe(): Observable<any> {
    return this.http.delete(`${this.base}/briefing/subscribe`, { headers: this.authHeaders() });
  }
}