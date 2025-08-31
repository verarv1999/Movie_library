import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { TMDB } from '../../environments/tmdb';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { MovieApi } from '../models/movie.model';

@Injectable({ providedIn: 'root' })
export class MovieApiService {
  private base = TMDB.apiBase;
  private key = TMDB.apiKey;
  imageBase = TMDB.imageBase;

  constructor(private http: HttpClient) {}

  /** Helper para construir params con apiKey + idioma por defecto */
  private params(extra?: Record<string, string | number | boolean>) {
    let p = new HttpParams()
      .set('api_key', this.key)
      .set('language', 'es-ES'); // quita si prefieres en inglés
    if (extra) {
      for (const [k, v] of Object.entries(extra)) p = p.set(k, String(v));
    }
    return p;
  }

  /** Buscador */
  search(query: string, page = 1): Observable<MovieApi[]> {
    return this.http
      .get<{ results: MovieApi[] }>(`${this.base}/search/movie`, {
        params: this.params({ query, page, include_adult: false })
      })
      .pipe(map(res => res.results || []));
  }

  /** Detalle de película */
  details(id: number): Observable<MovieApi> {
    return this.http.get<MovieApi>(`${this.base}/movie/${id}`, {
      params: this.params()
    });
  }

  /** Catálogo de géneros */
  genres(): Observable<{ id: number; name: string }[]> {
    return this.http
      .get<{ genres: { id: number; name: string }[] }>(
        `${this.base}/genre/movie/list`,
        { params: this.params() }
      )
      .pipe(map(r => r.genres));
  }

  /** Tendencias (día/semana) para recomendaciones */
  trending(window: 'day' | 'week' = 'week', page = 1): Observable<MovieApi[]> {
    return this.http
      .get<{ results: MovieApi[] }>(
        `${this.base}/trending/movie/${window}`,
        { params: this.params({ page }) }
      )
      .pipe(map(r => r.results || []));
  }

  /** En cartelera (ahora en cines) */
  nowPlaying(page = 1, region = 'ES'): Observable<MovieApi[]> {
    return this.http
      .get<{ results: MovieApi[] }>(
        `${this.base}/movie/now_playing`,
        { params: this.params({ page, region }) }
      )
      .pipe(map(r => r.results || []));
  }

  /** Populares (opcional) */
  popular(page = 1): Observable<MovieApi[]> {
    return this.http
      .get<{ results: MovieApi[] }>(
        `${this.base}/movie/popular`,
        { params: this.params({ page }) }
      )
      .pipe(map(r => r.results || []));
  }
}
