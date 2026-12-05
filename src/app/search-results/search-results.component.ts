import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SearchService, SearchResult } from '../search.service';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-search-results',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="search-page">
      <div class="page-header">
        <button class="back-btn" (click)="goBack()">← Back</button>
        <h1>Search results for "{{ query }}"</h1>
        <span class="result-count">{{ results.length }} results</span>
      </div>

      <div class="results-grid" *ngIf="results.length > 0">
        <div class="result-card" *ngFor="let r of results" [routerLink]="resultLink(r)">
          <div class="type-badge">{{ r.type }}</div>
          <div class="result-info">
            <h3>{{ r.title }}</h3>
            <p class="subtitle">{{ r.subtitle }}</p>
            <div class="meta" *ngIf="r.date">{{ r.date }}</div>
            <div class="meta" *ngIf="r.price">
              <span class="price" [class.up]="r.up">{{ r.price }}</span>
              <span class="change" [class.up]="r.up === true" [class.down]="r.up === false">{{ r.change == null ? 'Unavailable' : r.change + '%' }}</span>
            </div>
            <div class="meta" *ngIf="r.yesPercent !== undefined">
              Yes: {{ r.yesPercent }}% · No: {{ r.noPercent }}% · 24h volume: {{ r.volume }}
              <a *ngIf="r.sourceUrl" [href]="r.sourceUrl" target="_blank" rel="noopener noreferrer" (click)="$event.stopPropagation()">View provider market ↗</a>
            </div>
          </div>
          <div class="type-icon">{{ typeEmoji(r.type) }}</div>
        </div>
      </div>

      <div class="empty-state" *ngIf="results.length === 0">
        <div class="empty-icon">🔍</div>
        <h3>No results found</h3>
        <p>Try searching for Bitcoin, Ethereum, regulation, ETF, or a token name.</p>
      </div>
    </div>
  `,
  styles: [`
    .search-page { padding: 24px; max-width: 900px; margin: 0 auto; color: #eaecef; }
    .page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; }
    .back-btn { background: #151a21; border: 1px solid #2b3139; color: #eaecef; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 0.9rem; }
    .back-btn:hover { border-color: #3772ff; }
    h1 { margin: 0; font-size: 1.5rem; }
    .result-count { margin-left: auto; background: #2b3139; padding: 6px 12px; border-radius: 20px; font-size: 0.85rem; color: #848e9c; }
    .results-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
    .result-card { background: #151a21; border: 1px solid #2b3139; border-radius: 12px; padding: 16px; cursor: pointer; transition: all 0.2s; text-decoration: none; color: inherit; display: block; }
    .result-card:hover { border-color: #3772ff; transform: translateY(-2px); }
    .type-badge { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #3772ff; font-weight: 700; margin-bottom: 8px; }
    .result-info h3 { margin: 0 0 6px; font-size: 1.1rem; }
    .subtitle { font-size: 0.85rem; color: #848e9c; margin-bottom: 8px; }
    .meta { font-size: 0.8rem; color: #848e9c; margin-bottom: 6px; }
    .price { font-weight: 700; font-size: 1.1rem; }
    .price.up { color: #0ecb81; }
    .price.down { color: #f6465d; }
    .change { font-size: 0.9rem; font-weight: 600; margin-left: 8px; }
    .change.up { color: #0ecb81; }
    .change.down { color: #f6465d; }
    .type-icon { font-size: 2rem; opacity: 0.3; }
    .empty-state { text-align: center; padding: 60px 20px; color: #848e9c; }
    .empty-icon { font-size: 3rem; margin-bottom: 16px; }
  `]
})
export class SearchResultsComponent implements OnInit {
  private searchService = inject(SearchService);
  private route = inject(ActivatedRoute);
  query = '';
  results: SearchResult[] = [];

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.query = params['q'] || '';
      if (this.query) this.searchService.search(this.query).subscribe(r => this.results = r);
    });
  }

  goBack() { window.history.back(); }

  resultLink(r: SearchResult) {
    if (r.type === 'video') return ['/videos'];
    if (r.type === 'news') return ['/news'];
    if (r.type === 'market') return ['/markets'];
    if (r.type === 'token') return ['/charts'];
    return ['/'];
  }

  typeEmoji(type: string) {
    switch (type) {
      case 'news': return '📰';
      case 'video': return '🎬';
      case 'market': return '🎯';
      case 'token': return '🪙';
      default: return '🔍';
    }
  }
}