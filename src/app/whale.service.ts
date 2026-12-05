import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, timer } from 'rxjs';
import { exhaustMap } from 'rxjs/operators';
import { environment } from '../environments/environment';

export interface WhaleTransaction {
  blockchain: string;
  coinSymbol: string;
  type: string;
  amount: string;
  usdValue: string;
  walletAddress: string;
  transactionHash: string;
  timestamp: number;
}

export interface WhaleFeed {
  configured: boolean;
  connected: boolean;
  lastUpdated: number;
  message: string;
  transactions: WhaleTransaction[];
}

@Injectable({
  providedIn: 'root'
})
export class WhaleService {

  private apiUrl = environment.javaUrl + '/whales';

  constructor(private http: HttpClient) { }

  getWhales(): Observable<WhaleFeed> {
    return timer(0, 10000).pipe(
      exhaustMap(() => this.http.get<WhaleFeed>(this.apiUrl))
    );
  }
}
