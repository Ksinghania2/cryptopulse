import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { WhaleFeed, WhaleService, WhaleTransaction } from '../whale.service';
import { StateMessageComponent } from '../shared';

@Component({
  selector: 'app-movements',
  standalone: true,
  imports: [CommonModule, StateMessageComponent],
  templateUrl: './movements.component.html',
  styleUrl: './movements.component.scss'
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
