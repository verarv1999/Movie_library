import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MovieApiService } from '../services/movie-api.service';
import { LibraryService } from '../services/library.service';
import { MovieApi } from '../models/movie.model';

@Component({
  standalone: true,
  selector: 'app-search',
  imports: [CommonModule],
  template: `
    <section class="toolbar">
      <div class="searchbar">
        <input
          class="search-input"
          placeholder="Busca una película..."
          [value]="q()"
          (input)="onInput($event)"
          (keydown.enter)="doSearch()" />
        <button class="btn" type="button" (click)="doSearch()">Buscar</button>
      </div>
    </section>

    <div class="container">
      <!-- Recomendaciones (inicio) -->
      @if (!tried() && recs().length) {
        <h2 class="h2">Novedades y tendencias</h2>
        <ul class="lib-list">
          @for (m of recs(); track m.id) {
            <li class="lib-card">
              <div class="poster">
                @if (m.poster_path) { <img [src]="img(m.poster_path!)" [alt]="m.title" /> }
              </div>

              <h4 class="title" [title]="m.title">{{ m.title }}</h4>

              <div class="pill"
                   [class.pending]="isPending(m.id)"
                   [class.watched]="isWatched(m.id)">
                {{
                  isPending(m.id) ? 'Pendiente ✓' :
                  isWatched(m.id) ? 'Vista ✓' : 'Sin añadir'
                }}
              </div>

              <div class="actions">
                <button type="button"
                        class="btn--chip"
                        [class.is-pending]="isPending(m.id)"
                        (click)="togglePending(m)">
                  Pendiente
                </button>

                <button type="button"
                        class="btn--chip"
                        [class.is-watched]="isWatched(m.id)"
                        (click)="toggleWatched(m)">
                  Vista
                </button>

                <button class="btn--link" type="button" (click)="openDetail(m.id)">Detalle</button>
              </div>
            </li>
          }
        </ul>
      }

      <!-- Resultados -->
      @if (tried()) {
        @if (results().length === 0) {
          <p class="empty">No se encontraron resultados.</p>
        } @else {
          <h2 class="h2">Resultados</h2>
          <ul class="lib-list">
            @for (m of results(); track m.id) {
              <li class="lib-card">
                <div class="poster">
                  @if (m.poster_path) { <img [src]="img(m.poster_path!)" [alt]="m.title" /> }
                </div>

                <h4 class="title" [title]="m.title">{{ m.title }}</h4>

                <div class="pill"
                     [class.pending]="isPending(m.id)"
                     [class.watched]="isWatched(m.id)">
                  {{
                    isPending(m.id) ? 'Pendiente ✓' :
                    isWatched(m.id) ? 'Vista ✓' : 'Sin añadir'
                  }}
                </div>

                <div class="actions">
                  <button type="button"
                          class="btn--chip"
                          [class.is-pending]="isPending(m.id)"
                          (click)="togglePending(m)">
                    Pendiente
                  </button>

                  <button type="button"
                          class="btn--chip"
                          [class.is-watched]="isWatched(m.id)"
                          (click)="toggleWatched(m)">
                    Vista
                  </button>

                  <button class="btn--link" type="button" (click)="openDetail(m.id)">Detalle</button>
                </div>
              </li>
            }
          </ul>
        }
      }
    </div>
  `
})
export class SearchPage {
  // estado
  q = signal('');
  tried = signal(false);
  results = signal<MovieApi[]>([]);
  recs = signal<MovieApi[]>([]);

  constructor(
    private api: MovieApiService,
    private lib: LibraryService,
    private router: Router,
  ) {
    this.loadRecommendations();
  }

  // ---- UI helpers
  onInput(ev: Event) {
    this.q.set((ev.target as HTMLInputElement).value);
  }

  img(path: string) { return this.api.imageBase + path; }

  // Importante: no leer this.lib en campos de clase; usar el servicio cuando haga falta
  isPending = (id: number) => this.lib.entries().some(e => e.id === id && e.status === 'pending');
  isWatched = (id: number) => this.lib.entries().some(e => e.id === id && e.status === 'watched');

  // ---- Buscar
  doSearch() {
    const term = this.q().trim();
    if (!term) { this.tried.set(false); return; }
    this.api.search(term).subscribe(r => {
      this.results.set(r ?? []);
      this.tried.set(true);
    });
  }

  // ---- Recomendaciones
  loadRecommendations() {
    this.api.trending('week').subscribe(t => {
      if (t?.length) this.recs.set(t.slice(0, 18));
      else this.api.nowPlaying().subscribe(n => this.recs.set(n.slice(0, 18)));
    });
  }

  // ---- Navegación
  openDetail(id: number) {
    this.router.navigate(['/movie', id]);
  }

  // ---- Acciones de estado
  togglePending(m: MovieApi) {
    const s = this.lib.statusOf(m.id);
    if (s === null) { this.lib.addPending(m); return; }
    if (s === 'pending') this.lib.remove(m.id);
    else if (s === 'watched') this.lib.setPending(m.id);
  }

  toggleWatched(m: MovieApi) {
    const s = this.lib.statusOf(m.id);
    if (s === null) { this.lib.addPending(m); this.lib.setWatched(m.id); return; }
    if (s === 'pending') this.lib.setWatched(m.id);
    else if (s === 'watched') {
      const warn = this.lib.hasNotes(m.id);
      const ok = !warn || confirm('Esta película tiene valoración o comentarios. ¿Quitarla de tu biblioteca?');
      if (ok) this.lib.remove(m.id);
    }
  }
}
