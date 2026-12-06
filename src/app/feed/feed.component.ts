import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, ViewChildren, QueryList, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { forkJoin, of, Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { MarketService } from '../market.service';
import { StateMessageComponent } from '../shared';

type FeedKind = 'news' | 'video';

interface FeedItem {
  key: string;
  kind: FeedKind;
  title: string;
  meta: string;
  link?: string;
  videoId?: string;
  thumbnail?: string;
  image?: string;
}

interface VideoFeedItem {
  title: string;
  link: string;
  guid?: string;
  thumbnail?: string;
  enclosure?: { link?: string };
}

const CHANNELS = [
  { channel: 'Coin Bureau', id: 'UCqK_GSMbpiV8spgD3ZGloSw' },
  { channel: 'Bankless', id: 'UCAl9Ld79qaZxp9JzEOwd3aA' },
  { channel: 'Whiteboard Crypto', id: 'UCsYYksPHiGqXHPoHI-fm5sg' },
  { channel: 'Altcoin Daily', id: 'UCbLhGKVY-bJPcawebgtNfbw' }
];

@Component({
  selector: 'app-feed',
  standalone: true,
  imports: [CommonModule, StateMessageComponent],
  templateUrl: './feed.component.html',
  styleUrl: './feed.component.scss'
})
export class FeedComponent implements OnInit, AfterViewInit {
  private http = inject(HttpClient);
  private market = inject(MarketService);
  private sanitizer = inject(DomSanitizer);
  private destroyRef = inject(DestroyRef);

  @ViewChild('feed') private feedEl?: ElementRef;
  @ViewChild('sentinel') private sentinelEl?: ElementRef;
  @ViewChildren('shortCard') private cards?: QueryList<ElementRef>;

  items: FeedItem[] = [];
  loading = true;
  loadingMore = false;
  error = '';
  activeKey = '';

  private cardObserver?: IntersectionObserver;
  private sentinelObserver?: IntersectionObserver;
  private videoCache: FeedItem[] = [];

  ngOnInit() {
    this.loadBatch(true);
  }

  ngAfterViewInit() {
    this.setupObservers();
  }

  private setupObservers() {
    this.cardObserver?.disconnect();
    this.sentinelObserver?.disconnect();

    if (this.feedEl) {
      this.cardObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const key = (entry.target as HTMLElement).dataset['key'];
            if (key && key !== this.activeKey) { this.activeKey = key; break; }
          }
        }
      }, { root: this.feedEl.nativeElement, threshold: 0.6 });
      this.cards?.forEach(card => this.cardObserver!.observe(card.nativeElement));
    }

    if (this.sentinelEl) {
      this.sentinelObserver = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) this.loadBatch(false);
      }, { root: this.feedEl?.nativeElement, threshold: 0.1 });
      this.sentinelObserver.observe(this.sentinelEl.nativeElement);
    }
  }

  private loadBatch(reset: boolean) {
    if (reset) {
      this.loading = true;
      this.error = '';
    } else {
      if (this.loadingMore) return;
      this.loadingMore = true;
    }

    forkJoin({
      news: this.fetchNews().pipe(catchError(() => of([] as FeedItem[]))),
      videos: this.fetchVideos().pipe(catchError(() => of(this.videoCache)))
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ news, videos }) => {
        const merged = this.interleave(news, videos);
        if (reset) {
          this.items = merged;
          this.loading = false;
          if (merged.length) this.activeKey = merged[0].key + '#0';
          if (!merged.length) this.error = 'No content is available right now.';
        } else {
          this.items = [...this.items, ...merged];
          this.loadingMore = false;
        }
        setTimeout(() => this.setupObservers());
      },
      error: () => {
        this.loading = false;
        this.loadingMore = false;
        this.error = 'Could not load the feed. Check the connection and retry.';
      }
    });
  }

  private fetchNews(): Observable<FeedItem[]> {
    return this.market.getNews().pipe(
      map(articles => (articles || [])
        .filter(a => a.title && a.title !== 'News Feed Unavailable')
        .map((a, i): FeedItem => ({
          key: `news-${a.link || i}`,
          kind: 'news',
          title: a.title,
          meta: `${a.source} · ${a.date}`,
          link: a.link,
          image: a.image
        })))
    );
  }

  private fetchVideos() {
    return forkJoin(CHANNELS.map(channel =>
      this.http.get<{ status: string; items: VideoFeedItem[] }>('https://api.rss2json.com/v1/api.json', {
        params: { rss_url: `https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}` }
      }).pipe(
        map(feed => feed.status === 'ok'
          ? feed.items.map((item, i): FeedItem => {
            const id = item.guid?.match(/yt:video:([\w-]{11})/)?.[1]
              ?? item.link.match(/[?&]v=([\w-]{11})/)?.[1];
            return {
              key: `video-${id || channel.channel + i}`,
              kind: 'video',
              title: item.title,
              meta: channel.channel,
              videoId: id,
              thumbnail: item.thumbnail || item.enclosure?.link || (id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '')
            };
          })
          : []),
        catchError(() => of([] as FeedItem[]))
      )
    )).pipe(map(feeds => {
      const videos = feeds.flat();
      if (videos.length) this.videoCache = videos;
      return videos;
    }));
  }

  private interleave(news: FeedItem[], videos: FeedItem[]): FeedItem[] {
    const out: FeedItem[] = [];
    const max = Math.max(news.length, videos.length);
    for (let i = 0; i < max; i++) {
      if (news[i]) out.push(news[i]);
      if (videos[i]) out.push(videos[i]);
    }
    return out;
  }

  embed(id: string): SafeResourceUrl | null {
    if (!/^[\w-]{11}$/.test(id)) return null;
    const url = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&controls=1&playsinline=1&rel=0&playlist=${id}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  onErr(event: Event) { (event.target as HTMLImageElement).style.visibility = 'hidden'; }

  trackIndex(index: number): number { return index; }

  reload() { this.loadBatch(true); }
}