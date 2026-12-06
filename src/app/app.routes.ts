import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { VideosComponent } from './videos/videos.component';
import { ChartsComponent } from './charts/charts.component';
import { NewsComponent } from './news/news.component';
import { MarketsComponent } from './markets/markets.component';
import { SearchResultsComponent } from './search-results/search-results.component';
import { InvestmentsComponent } from './investments/investments.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'search', component: SearchResultsComponent },
  { path: 'videos', component: VideosComponent },
  { path: 'charts', component: ChartsComponent },
  { path: 'news', component: NewsComponent },
  { path: 'markets', component: MarketsComponent },
  { path: 'investments', component: InvestmentsComponent },
  { path: '**', redirectTo: '' }
];
