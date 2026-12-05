import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { WhaleFeed, WhaleService, WhaleTransaction } from '../whale.service';

@Component({
  selector: 'app-movements',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page">
      <div class="head"><h1>Whale Movements</h1><span class="provider">WHALE ALERT</span></div>
      <p class="intro">On-chain alerts from Whale Alert. No demo transactions are shown.</p>
      <div class="list">
        <div *ngFor="let w of whales" class="card">
          <div class="row"><span class="coin">{{ w.coinSymbol }} · {{ w.blockchain }}</span><span class="type">{{ w.type }}</span></div>
          <div class="amount">{{ w.amount }} {{ w.coinSymbol }}</div>
          <div class="value">{{ w.usdValue }}</div>
          <div class="wallet">From {{ w.walletAddress }}</div>
          <div class="value">{{ w.timestamp * 1000 | date:'medium' }}</div>
          <div class="wallet" *ngIf="w.transactionHash">Transaction {{ w.transactionHash | slice:0:18 }}…</div>
        </div>
        <div *ngIf="loading" class="empty">Connecting to provider…</div>
        <div *ngIf="feedMessage" class="empty">{{ feedMessage }}</div>
        <div *ngIf="error" class="error" role="alert">{{ error }}</div>
      </div>
    </div>
  `,
  styles: [`.page{padding:24px;color:#eaecef}h1{margin:0}.head{display:flex;align-items:center;gap:12px;margin-bottom:8px}.provider{color:#d8c278;font-size:11px;font-weight:700;letter-spacing:.08em}.intro{color:#a7afa6;margin-bottom:16px}.list{display:flex;flex-direction:column;gap:12px}.card{background:#151a21;border:1px solid #2b3139;border-radius:8px;padding:14px}.row{display:flex;justify-content:space-between;margin-bottom:8px}.coin{font-weight:700}.type{font-size:12px;color:#d4d8cf}.amount{font-size:18px;font-weight:700}.value{color:#a7afa6;font-size:13px}.wallet{color:#a7afa6;font-size:12px;margin-top:6px;font-family:monospace;overflow-wrap:anywhere}.empty,.error{color:#a7afa6;padding:24px;text-align:center}.error{color:#f19aa4}`]
})
export class MovementsComponent implements OnInit {
  private ws: WhaleService = inject(WhaleService);
  private destroyRef = inject(DestroyRef);
  whales: WhaleTransaction[] = [];
  loading = true;
  error = '';
  feedMessage = '';
  ngOnInit() {
    this.ws.getWhales().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (feed: WhaleFeed) => {
        this.whales = feed.transactions;
        this.feedMessage = feed.message;
        this.loading = false;
        this.error = '';
      },
      error: () => {
        this.loading = false;
        this.error = 'Whale Alert feed is unavailable.';
      }
    });
  }
}