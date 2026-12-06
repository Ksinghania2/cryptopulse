import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MarketService, CryptoNews } from '../market.service';

const REG_KEYWORDS = ['regulation', 'sec', 'etf', 'law', 'ban', 'compliance', 'policy', 'government', 'court', 'lawsuit', 'approve', 'reject'];

@Component({
  selector: 'app-regulations',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './regulations.component.html',
  styleUrl: './regulations.component.scss'
})
export class RegulationsComponent implements OnInit {
  private ms: MarketService = inject(MarketService);
  private destroyRef = inject(DestroyRef);
  regs: CryptoNews[] = [];

  ngOnInit() {
    this.ms.getNews().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((list: CryptoNews[]) => {
      this.regs = list.filter((a: CryptoNews) => {
        const t = a.title.toLowerCase();
        return REG_KEYWORDS.some(k => t.includes(k));
      });
      if (this.regs.length === 0) this.regs = list;
    });
  }
}
