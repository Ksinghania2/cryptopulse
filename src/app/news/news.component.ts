import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { timer } from 'rxjs';
import { MarketService, CryptoNews } from '../market.service';
import { StateMessageComponent } from '../shared';

@Component({
  selector: 'app-news',
  standalone: true,
  imports: [CommonModule, FormsModule, StateMessageComponent],
  templateUrl: './news.component.html',
  styleUrl: './news.component.scss'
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
