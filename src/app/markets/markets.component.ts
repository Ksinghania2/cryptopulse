import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { timer } from 'rxjs';
import { StateMessageComponent } from '../shared';
import { MarketService } from '../market.service';

@Component({
  selector: 'app-markets',
  standalone: true,
  imports: [CommonModule, StateMessageComponent],
  templateUrl: './markets.component.html',
  styleUrl: './markets.component.scss'
})
export class MarketsComponent implements OnInit {
  private ms: MarketService = inject(MarketService);
  private destroyRef = inject(DestroyRef);
  markets: any[] = [];
  loading = false;
  error = '';

  ngOnInit() { this.load(); timer(30000, 30000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load()); }

  load() {
    this.loading = true;
    this.error = '';
    this.ms.getPredictions().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: any[]) => {
        this.markets = data;
        this.loading = false;
      },
      error: () => { this.error = 'Could not load prediction markets. Check the backend connection.'; this.loading = false; }
    });
  }
}
