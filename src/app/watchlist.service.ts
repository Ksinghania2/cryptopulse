import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

const STORAGE_KEY = 'cryptopulse.watchlist.v1';

@Injectable({ providedIn: 'root' })
export class WatchlistService {
  private readonly _symbols = new BehaviorSubject<string[]>(this.read());
  readonly symbols$ = this._symbols.asObservable();

  get value(): string[] { return this._symbols.value; }

  has(symbol: string): boolean { return this._symbols.value.includes(symbol); }

  toggle(symbol: string): void {
    const current = this._symbols.value;
    const next = current.includes(symbol)
      ? current.filter(s => s !== symbol)
      : [...current, symbol];
    this._symbols.next(next);
    this.write(next);
  }

  add(symbol: string): void {
    if (!this.has(symbol)) this.toggle(symbol);
  }

  remove(symbol: string): void {
    if (this.has(symbol)) this.toggle(symbol);
  }

  private read(): string[] {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string') : [];
    } catch { return []; }
  }

  private write(symbols: string[]): void {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(symbols)); } catch { /* ignore */ }
  }
}