import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { timer } from 'rxjs';
import { MarketService, CryptoNews } from '../market.service';
import { StateMessageComponent, BadgeComponent } from '../shared';

@Component({
  selector: 'app-news',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page">
    <div class="head"><h1>Crypto News</h1><button class="refresh" type="button" (click)="load()">Refresh</button></div>
      <input class="search" [(ngModel)]="q" placeholder="Search news..." />
    <p *ngIf="loading" class="empty">Loading news…</p>
    <p *ngIf="error && !loading" class="error" role="alert">{{ error }}</p>
    <div class="list">
      <a *ngFor="let a of filtered" [href]="a.link" target="_blank" class="card">
          <div class="meta">{{ a.source }} · {{ a.date }}</div>
          <div class="title">{{ a.title }}</div>
        </a>
        <div *ngIf="!loading && !error && !filtered.length" class="empty">No articles match this search.</div>
      </div>
    </div>
  `,
  styles: [`.page{padding:24px;color:#eaecef}.head{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}h1{margin:0}.refresh{border:1px solid #64572b;border-radius:8px;background:#282719;color:#fcd535;padding:8px 13px;cursor:pointer}.search{width:100%;max-width:400px;padding:10px 14px;background:#151a21;border:1px solid #2b3139;border-radius:20px;color:#eaecef;margin-bottom:16px}.list{display:flex;flex-direction:column;gap:12px}.card{background:#151a21;border:1px solid #2b3139;border-radius:12px;padding:14px;text-decoration:none;color:#eaecef;transition:border-color .2s}.card:hover{border-color:#3772ff}.meta{font-size:12px;color:#848e9c;margin-bottom:6px}.title{font-weight:600}.empty,.error{color:#848e9c;padding:24px;text-align:center}.error{color:#f19aa4}`]
})
export class NewsComponent implements OnInit {
  private ms: MarketService = inject(MarketService);
  private destroyRef = inject(DestroyRef);
  articles: CryptoNews[] = [];
  q = '';
  loading = true;
  error = '';
  ngOnInit() {
    this.load();
    timer(60000, 60000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }
  load() {
    this.loading = true;
    this.ms.getNews().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (articles) => {
        const unavailable = articles.length === 1 && articles[0].title === 'News Feed Unavailable';
        this.articles = unavailable ? [] : articles;
        this.error = unavailable ? 'The news provider is currently unavailable. Try again shortly.' : '';
        this.loading = false;
      },
      error: () => {
        this.error = 'Could not load news. Check the backend connection and try again.';
        this.loading = false;
      }
    });
  }
  get filtered() {
    const q = this.q.toLowerCase();
    return this.articles.filter(a => !q || a.title.toLowerCase().includes(q) || a.source.toLowerCase().includes(q));
  }
}