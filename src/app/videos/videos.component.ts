import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { forkJoin, of, timer, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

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
  imports: [CommonModule],
  template: `
    <div class="page">
      <div class="head"><h1>Crypto Videos</h1><button class="refresh" (click)="load()">Refresh</button></div>
      <div class="grid">
        <button class="card" type="button" *ngFor="let v of videos" (click)="play(v)">
          <div class="thumb"><img [src]="v.thumbnail" [alt]="v.title" loading="lazy" (error)="onErr($event)"/><span class="play">▶</span></div>
          <div class="info"><div class="title">{{v.title}}</div><div class="meta">{{v.channel}}</div></div>
        </button>
        <ng-container *ngIf="loading"><div class="skel" *ngFor="let i of [1,2,3,4,5,6]"></div></ng-container>
      </div>
      <div *ngIf="error && !loading" class="empty error" role="alert">{{ error }}</div>
      <div *ngIf="!videos.length && !loading && !error" class="empty">No videos are currently available.</div>
      <div class="modal" *ngIf="current" (click)="current=null">
        <div class="box" (click)="$event.stopPropagation()">
          <button class="close" (click)="current=null">✕</button>
          <iframe *ngIf="embed(current.id) as safeUrl" [src]="safeUrl" frameborder="0" allowfullscreen allow="autoplay;encrypted-media"></iframe>
          <p *ngIf="!embed(current.id)" class="error">This video has an invalid video ID.</p>
          <div class="mt">{{current.title}}</div><div class="mc">{{current.channel}}</div>
        </div>
      </div>
    </div>
  `,
  styles: [`.page{padding:24px;color:#eaecef}.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}h1{margin:0}.refresh{background:#282719;color:#fcd535;border:1px solid #64572b;padding:8px 14px;border-radius:8px;cursor:pointer;font-weight:600}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}.card{width:100%;padding:0;text-align:left;background:#151a21;border-radius:12px;overflow:hidden;border:1px solid #2b3139;color:#eaecef;cursor:pointer;transition:transform .15s,border-color .15s}.card:hover{transform:translateY(-4px);border-color:#3772ff}.thumb{position:relative;aspect-ratio:16/9;background:#0b0e11;overflow:hidden}.thumb img{width:100%;height:100%;object-fit:cover}.play{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:40px;color:#fff;background:rgba(0,0,0,.35);opacity:0;transition:opacity .2s}.card:hover .play{opacity:1}.info{padding:12px}.title{font-weight:600;margin-bottom:4px;line-height:1.3}.meta{font-size:12px;color:#848e9c}.skel{height:220px;background:linear-gradient(90deg,#1e2329 25%,#2b3139 50%,#1e2329 75%);background-size:200% 100%;animation:shimmer 1.5s infinite;border-radius:12px}@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}.empty,.error{color:#848e9c;padding:40px;text-align:center}.error{color:#f19aa4}.modal{position:fixed;inset:0;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;z-index:1000;padding:20px}.box{background:#151a21;border-radius:12px;width:100%;max-width:900px;position:relative;padding:12px}.box iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:8px}.close{position:absolute;top:8px;right:12px;background:transparent;border:none;color:#eaecef;font-size:20px;cursor:pointer}.mt{font-weight:700;margin-top:10px}.mc{font-size:12px;color:#848e9c}`]
})
export class VideosComponent implements OnInit {
  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);
  private sanitizer = inject(DomSanitizer);
  videos: Video[] = [];
  loading = true;
  current: Video | null = null;
  error = '';
  ngOnInit() { this.load(); timer(120000, 120000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load()); }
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
      next: (d) => { this.videos = d; this.loading = false; this.error = ''; },
      error: () => { this.loading = false; this.error = 'Could not load videos. Check the backend connection and try again.'; }
    });
  }
  play(v: Video) { this.current = v; }
  embed(id: string): SafeResourceUrl | null {
    if (!/^[\w-]{11}$/.test(id)) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`);
  }
  onErr(event: Event) { (event.target as HTMLImageElement).style.visibility = 'hidden'; }
}