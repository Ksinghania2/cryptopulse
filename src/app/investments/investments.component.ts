import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

type AssetCategory = 'Precious metals' | 'Real estate' | 'Commodities' | 'Private markets' | 'Collectibles';

interface InvestmentClass {
  category: AssetCategory;
  icon: string;
  title: string;
  summary: string;
  examples: string[];
  role: string;
  liquidity: string;
  risk: 'Moderate' | 'Moderate–high' | 'High' | 'Very high';
  color: string;
}

@Component({
  selector: 'app-investments',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './investments.component.html',
  styleUrl: './investments.component.scss'
})
export class InvestmentsComponent {
  readonly categories: Array<'All assets' | AssetCategory> = [
    'All assets',
    'Precious metals',
    'Real estate',
    'Commodities',
    'Private markets',
    'Collectibles'
  ];

  selectedCategory: 'All assets' | AssetCategory = 'All assets';

  readonly investments: InvestmentClass[] = [
    {
      category: 'Precious metals',
      icon: '✦',
      title: 'Precious metals',
      summary: 'Gold and silver have historically been used to diversify portfolios and may help preserve purchasing power during periods of inflation or uncertainty.',
      examples: ['Gold', 'Silver', 'Bullion funds'],
      role: 'Potential store of value',
      liquidity: 'High to moderate',
      risk: 'Moderate',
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
      risk: 'Moderate–high',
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
      risk: 'High',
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
      risk: 'Very high',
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
      risk: 'High',
      color: 'green'
    }
  ];

  get filteredInvestments(): InvestmentClass[] {
    return this.selectedCategory === 'All assets'
      ? this.investments
      : this.investments.filter(asset => asset.category === this.selectedCategory);
  }

  selectCategory(category: 'All assets' | AssetCategory): void {
    this.selectedCategory = category;
  }
}
