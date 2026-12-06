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
  templateUrl: './search-results.component.html',
  styleUrl: './search-results.component.scss'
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
