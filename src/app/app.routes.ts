import { Routes } from '@angular/router';
import { SearchPage } from './pages/search.page';
import { PendingPage } from './pages/pending.page';
import { WatchedPage } from './pages/watched.page';
import { MovieDetailPage } from './pages/movie-detail.page';

export const routes: Routes = [
  { path: 'search', component: SearchPage },
  { path: 'pending', component: PendingPage },
  { path: 'watched', component: WatchedPage },
  { path: 'movie/:id', component: MovieDetailPage },
  { path: '', pathMatch: 'full', redirectTo: 'search' },
  { path: '**', redirectTo: 'search' }
 

];
