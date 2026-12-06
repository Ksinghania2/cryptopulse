import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ExplainService, BriefingResponse } from '../explain.service';
import { StateMessageComponent } from '../shared';

@Component({
  selector: 'app-briefing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StateMessageComponent],
  templateUrl: './briefing.component.html',
  styleUrl: './briefing.component.scss'
})
export class BriefingComponent implements OnInit {
  private explain = inject(ExplainService);
  private destroyRef = inject(DestroyRef);

  loading = true;
  error = '';
  data: BriefingResponse | null = null;
  updatedAt: Date | null = null;

  channel = 'telegram';
  address = '';
  sendHour = 8;
  timezone = 'UTC';
  subscribeMessage = '';

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.error = '';
    this.explain.getBriefing('BTC,ETH,SOL,BNB,XRP').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: d => { this.data = d; this.updatedAt = new Date(); this.loading = false; },
      error: () => { this.error = 'Could not load today’s briefing.'; this.loading = false; }
    });
  }

  retry() { this.load(); }

  subscribe() {
    this.subscribeMessage = '';
    this.explain.subscribe({ channel: this.channel, address: this.address, sendHour: this.sendHour, timezone: this.timezone })
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => this.subscribeMessage = 'Subscribed. You’ll get the briefing at your chosen hour.',
        error: err => this.subscribeMessage = err.status === 401
          ? 'Connect your wallet first to subscribe.'
          : 'Could not subscribe. Please try again.'
      });
  }

  unsubscribe() {
    this.explain.unsubscribe().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.subscribeMessage = 'Unsubscribed.',
      error: err => this.subscribeMessage = err.status === 401 ? 'Connect your wallet first.' : 'Could not unsubscribe.'
    });
  }

  formatTime(ts: number): string {
    return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}