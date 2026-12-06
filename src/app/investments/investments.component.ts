import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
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

interface InvestItem {
  key: string;
  name: string;
  unit: string;
  currency: string;
  price: string;
  available: boolean;
  note: string;
}

interface StateRow {
  name: string;
  gold: string;
  silver: string;
  realestate: string;
}

interface InvestmentsResponse {
  country: string;
  state: string;
  currency: string;
  items: InvestItem[];
  states?: StateRow[];
}

@Component({
  selector: 'app-investments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './investments.component.html',
  styleUrl: './investments.component.scss'
})
export class InvestmentsComponent implements OnInit {
  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);

  readonly categories: Array<'All assets' | AssetCategory> = [
    'All assets', 'Precious metals', 'Real estate', 'Commodities', 'Private markets', 'Collectibles'
  ];
  selectedCategory: 'All assets' | AssetCategory = 'All assets';

  readonly countries = [
    { code: 'IN', name: 'India' },
    { code: 'US', name: 'United States' },
    { code: 'GB', name: 'United Kingdom' },
    { code: 'AE', name: 'UAE' }
  ];
  readonly indianStates = ['All', 'Delhi', 'Mumbai', 'Kolkata', 'Chennai', 'Bengaluru', 'Hyderabad', 'Ahmedabad', 'Pune'];

  country = 'IN';
  state = 'All';
  data: InvestmentsResponse | null = null;
  loading = true;
  error = '';
  updatedAt: Date | null = null;

  readonly investments: InvestmentClass[] = [
    {
      category: 'Precious metals', icon: '✦', title: 'Precious metals',
      summary: 'Gold and silver have historically been used to diversify portfolios and may help preserve purchasing power during periods of inflation or uncertainty.',
      examples: ['Gold', 'Silver', 'Bullion funds'], role: 'Potential store of value', liquidity: 'High to moderate', color: 'gold'
    },
    {
      category: 'Real estate', icon: '⌂', title: 'Real estate & REITs',
      summary: 'Property can generate rental income and appreciate over time. REITs provide a more accessible way to gain exposure to income-producing real estate.',
      examples: ['Rental property', 'Residential REITs', 'Commercial REITs'], role: 'Income & appreciation', liquidity: 'Varies by vehicle', color: 'blue'
    },
    {
      category: 'Commodities', icon: '◈', title: 'Commodities',
      summary: 'Physical resources can diversify a portfolio, but prices may move sharply with supply, demand, weather, and geopolitical events.',
      examples: ['Oil & energy', 'Agriculture', 'Industrial metals'], role: 'Inflation sensitivity', liquidity: 'Varies by vehicle', color: 'orange'
    },
    {
      category: 'Private markets', icon: '↗', title: 'Private equity & venture capital',
      summary: 'Private-market investments take stakes in established private companies or early-stage startups, typically with longer holding periods.',
      examples: ['Buyout funds', 'Growth equity', 'Startup funds'], role: 'Long-term growth potential', liquidity: 'Low', color: 'purple'
    },
    {
      category: 'Collectibles', icon: '◇', title: 'Tangible collectibles',
      summary: 'Fine wine, vintage cars, and graded trading cards may appeal to specialist collectors, but valuations can be subjective and selling can take time.',
      examples: ['Fine wine', 'Vintage cars', 'Graded cards'], role: 'Specialist diversification', liquidity: 'Very low', color: 'green'
    }
  ];

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.error = '';
    this.http.get<InvestmentsResponse>(`${environment.javaUrl}/stocks/investments`, {
      params: { country: this.country, state: this.state }
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => { this.data = res; this.updatedAt = new Date(); this.loading = false; },
      error: () => { this.error = 'Investment prices are unavailable right now.'; this.loading = false; }
    });
  }

  setCountry(code: string) { this.country = code; this.state = 'All'; this.load(); }
  setState(state: string) { this.state = state; this.load(); }

  symbol(currency: string): string {
    return ({ INR: '₹', USD: '$', GBP: '£', AED: 'د.إ' } as Record<string, string>)[currency] || '';
  }

  formatPrice(item: InvestItem): string {
    if (!item.available) return '—';
    const value = Number(item.price);
    if (!Number.isFinite(value)) return item.price;
    const locale = item.currency === 'INR' ? 'en-IN' : 'en-US';
    return this.symbol(item.currency) + value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  formatStatePrice(value: string): string {
    const n = Number(value);
    return Number.isFinite(n) ? '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : value;
  }

  get filteredInvestments(): InvestmentClass[] {
    return this.selectedCategory === 'All assets'
      ? this.investments
      : this.investments.filter(asset => asset.category === this.selectedCategory);
  }

  selectCategory(category: 'All assets' | AssetCategory): void { this.selectedCategory = category; }
}