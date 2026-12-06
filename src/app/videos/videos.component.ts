import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, ViewChildren, QueryList, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { forkJoin, of, timer, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { StateMessageComponent } from '../shared';

interface Video { id: string; title: string; channel: string; thumbnail: string; }
interface VideoFeedItem {
  title: string;
  link: string;
  guid?: string;
  thumbnail?: string;
  enclosure?: { link?: string };
  author?: string;
}

const CHANNELS = [
  { channel: 'Coin Bureau', id: 'UCqK_GSMbpiV8spgD3ZGloSw' },
  { channel: 'Bankless', id: 'UCAl9Ld79qaZxp9JzEOwd3aA' },
  { channel: 'Whiteboard Crypto', id: 'UCsYYksPHiGqXHPoHI-fm5sg' },
  { channel: 'Altcoin Daily', id: 'UCbLhGKVY-bJPcawebgtNfbw' }
];

@Component({
  selector: 'app-videos',
  standalone: true,
  imports: [CommonModule, StateMessageComponent],
  templateUrl: './videos.component.html',
  styleUrl: './videos.component.scss'
})
export class VideosComponent implements OnInit, AfterViewInit {
  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);
  private sanitizer = inject(DomSanitizer);

  @ViewChild('feed') private feedEl?: ElementRef;
  @ViewChildren('shortCard') private cards?: QueryList<ElementRef>;

  videos: Video[] = [];
  loading = true;
  error = '';
  activeId = '';
  private observer?: IntersectionObserver;

  ngOnInit() {
    this.load();
    timer(120000, 120000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }

  ngAfterViewInit() {
    this.setupObserver();
  }

  load() {
    this.loading = true;
    this.http.get<Video[]>(`${environment.javaUrl}/videos`).pipe(
      catchError(backendError => forkJoin(CHANNELS.map(channel =>
        this.http.get<{ status: string; items: VideoFeedItem[] }>('https://api.rss2json.com/v1/api.json', {
          params: { rss_url: `https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}` }
        }).pipe(
          map(feed => feed.status === 'ok'
            ? feed.items.map(item => {
              const id = item.guid?.match(/yt:video:([\w-]{11})/)?.[1]
                ?? item.link.match(/[?&]v=([\w-]{11})/)?.[1];
              return id ? {
                id,
                title: item.title,
                channel: channel.channel,
                thumbnail: item.thumbnail || item.enclosure?.link || `https://img.youtube.com/vi/${id}/hqdefault.jpg`
              } : null;
            }).filter((video): video is Video => video !== null)
            : []),
          catchError(() => of([] as Video[]))
        )
      )).pipe(
        map(feeds => {
          const videos = feeds.flat().slice(0, 24);
          if (!videos.length) throw backendError;
          return videos;
        }),
        catchError(() => throwError(() => backendError))
      ))
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.videos = d;
        this.loading = false;
        this.error = '';
        if (!this.activeId && d.length) this.activeId = d[0].id;
        setTimeout(() => this.setupObserver());
      },
      error: () => { this.loading = false; this.error = 'Could not load videos. Check the backend connection and try again.'; }
    });
  }

  private setupObserver() {
    this.observer?.disconnect();
    if (!this.feedEl) return;
    this.observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const id = (entry.target as HTMLElement).dataset['id'];
          if (id && id !== this.activeId) {
            this.activeId = id;
            break;
          }
        }
      }
    }, { root: this.feedEl.nativeElement, threshold: 0.6 });
    this.cards?.forEach(card => this.observer!.observe(card.nativeElement));
  }

  embed(id: string): SafeResourceUrl | null {
    if (!/^[\w-]{11}$/.test(id)) return null;
    const url = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&controls=1&playsinline=1&rel=0&playlist=${id}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  onErr(event: Event) { (event.target as HTMLImageElement).style.visibility = 'hidden'; }
}