import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'CryptoPulse — Live Crypto Market Dashboard', loadComponent: () => import('./home/home.component').then(m => m.HomeComponent) },
  { path: 'search', title: 'Search — CryptoPulse', loadComponent: () => import('./search-results/search-results.component').then(m => m.SearchResultsComponent) },
  { path: 'videos', title: 'Crypto Videos — CryptoPulse', loadComponent: () => import('./videos/videos.component').then(m => m.VideosComponent) },
  { path: 'shorts', title: 'Shorts — CryptoPulse', loadComponent: () => import('./feed/feed.component').then(m => m.FeedComponent) },
  { path: 'charts', title: 'Crypto Charts — CryptoPulse', loadComponent: () => import('./charts/charts.component').then(m => m.ChartsComponent) },
  { path: 'news', title: 'Crypto News — CryptoPulse', loadComponent: () => import('./news/news.component').then(m => m.NewsComponent) },
  { path: 'markets', title: 'Markets — CryptoPulse', loadComponent: () => import('./market-table/market-table.component').then(m => m.MarketTableComponent) },
  { path: 'coin/:symbol', title: 'Coin — CryptoPulse', loadComponent: () => import('./coin/coin.component').then(m => m.CoinComponent) },
  { path: 'briefing', title: 'Daily Briefing — CryptoPulse', loadComponent: () => import('./briefing/briefing.component').then(m => m.BriefingComponent) },
  { path: 'predictions', title: 'Prediction Markets — CryptoPulse', loadComponent: () => import('./markets/markets.component').then(m => m.MarketsComponent) },
  { path: 'investments', title: 'Investment Guide — CryptoPulse', loadComponent: () => import('./investments/investments.component').then(m => m.InvestmentsComponent) },
  { path: 'movements', title: 'Whale Movements — CryptoPulse', loadComponent: () => import('./movements/movements.component').then(m => m.MovementsComponent) },
  { path: 'ai', title: 'Market Factors — CryptoPulse', loadComponent: () => import('./ai-insights/ai-insights.component').then(m => m.AiInsightsComponent) },
  { path: 'analytics', title: 'Market Analytics — CryptoPulse', loadComponent: () => import('./analytics/analytics.component').then(m => m.AnalyticsComponent) },
  { path: 'regulations', title: 'Crypto Regulations — CryptoPulse', loadComponent: () => import('./regulations/regulations.component').then(m => m.RegulationsComponent) },
  { path: '**', title: 'Page Not Found — CryptoPulse', loadComponent: () => import('./not-found.component').then(m => m.NotFoundComponent) }
];