import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

type AssetCategory = 'Precious metals' | 'Real estate' | 'Commodities' | 'Private markets' | 'Collectibles';

interface InvestmentClass {
  category: AssetCategory;
  icon: string;
  title: string;
  summary: string;
  examples: string[];
  role: string;
  liquidity: string;
  color: string;
}

interface LiveInvestment {
  name: string;
  symbol: string;
  price: string;
  change: string;
  up: boolean;
  currency: string;
  unit: string;
  note: string;
  available: boolean;
}

@Component({
  selector: 'app-investments',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './investments.component.html',
  styleUrl: './investments.component.scss'
})
export class InvestmentsComponent implements OnInit {
  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);

  readonly categories: Array<'All assets' | AssetCategory> = [
    'All assets',
    'Precious metals',
    'Real estate',
    'Commodities',
    'Private markets',
    'Collectibles'
  ];

  selectedCategory: 'All assets' | AssetCategory = 'All assets';

  livePrices: LiveInvestment[] = [];
  liveLoading = true;
  liveError = '';
  liveUpdatedAt: Date | null = null;

  readonly investments: InvestmentClass[] = [
    {
      category: 'Precious metals',
      icon: '✦',
      title: 'Precious metals',
      summary: 'Gold and silver have historically been used to diversify portfolios and may help preserve purchasing power during periods of inflation or uncertainty.',
      examples: ['Gold', 'Silver', 'Bullion funds'],
      role: 'Potential store of value',
      liquidity: 'High to moderate',
      color: 'gold'
    },
    {
      category: 'Real estate',
      icon: '⌂',
      title: 'Real estate & REITs',
      summary: 'Property can generate rental income and appreciate over time. REITs provide a more accessible way to gain exposure to income-producing real estate.',
      examples: ['Rental property', 'Residential REITs', 'Commercial REITs'],
      role: 'Income & appreciation',
      liquidity: 'Varies by vehicle',
      color: 'blue'
    },
    {
      category: 'Commodities',
      icon: '◈',
      title: 'Commodities',
      summary: 'Physical resources can diversify a portfolio, but prices may move sharply with supply, demand, weather, and geopolitical events.',
      examples: ['Oil & energy', 'Agriculture', 'Industrial metals'],
      role: 'Inflation sensitivity',
      liquidity: 'Varies by vehicle',
      color: 'orange'
    },
    {
      category: 'Private markets',
      icon: '↗',
      title: 'Private equity & venture capital',
      summary: 'Private-market investments take stakes in established private companies or early-stage startups, typically with longer holding periods.',
      examples: ['Buyout funds', 'Growth equity', 'Startup funds'],
      role: 'Long-term growth potential',
      liquidity: 'Low',
      color: 'purple'
    },
    {
      category: 'Collectibles',
      icon: '◇',
      title: 'Tangible collectibles',
      summary: 'Fine wine, vintage cars, and graded trading cards may appeal to specialist collectors, but valuations can be subjective and selling can take time.',
      examples: ['Fine wine', 'Vintage cars', 'Graded cards'],
      role: 'Specialist diversification',
      liquidity: 'Very low',
      color: 'green'
    }
  ];

  ngOnInit() {
    this.loadLivePrices();
  }

  loadLivePrices() {
    this.liveLoading = true;
    this.liveError = '';
    this.http.get<LiveInvestment[]>(`${environment.javaUrl}/stocks/india-investments`).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: rows => {
        this.livePrices = rows || [];
        this.liveUpdatedAt = new Date();
        this.liveLoading = false;
      },
      error: () => {
        this.liveError = 'Live prices are unavailable right now.';
        this.liveLoading = false;
      }
    });
  }

  formatPrice(row: LiveInvestment): string {
    if (!row.available) return '—';
    const value = Number(row.price);
    if (!Number.isFinite(value)) return row.price;
    if (row.currency === 'INR') {
      return '₹' + value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  get filteredInvestments(): InvestmentClass[] {
    return this.selectedCategory === 'All assets'
      ? this.investments
      : this.investments.filter(asset => asset.category === this.selectedCategory);
  }

  selectCategory(category: 'All assets' | AssetCategory): void {
    this.selectedCategory = category;
  }
}