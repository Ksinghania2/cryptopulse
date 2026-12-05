import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface SearchResult {
  type: 'news' | 'video' | 'market' | 'token';
  title: string;
  subtitle: string;
  link?: string;
  id?: string;
  thumbnail?: string;
  date?: string;
  yesPercent?: number;
  noPercent?: number;
  volume?: string;
  sourceUrl?: string;
  price?: string;
  change?: string;
  up?: boolean | null;
}

@Injectable({ providedIn: 'root' })
export class SearchService {
  private http = inject(HttpClient);

  search(q: string): Observable<SearchResult[]> {
    return this.http.get<SearchResult[]>(`${environment.javaUrl}/search`, { params: { q } });
  }
}