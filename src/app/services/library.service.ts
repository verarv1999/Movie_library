// src/app/services/library.service.ts
import { Injectable, signal, effect, computed } from '@angular/core';
import { LibraryEntry, MovieApi } from '../models/movie.model';
import { TMDB } from '../../environments/tmdb';
import { MovieApiService } from './movie-api.service';

const STORAGE_KEY = 'movie-library-v1';

@Injectable({ providedIn: 'root' })
export class LibraryService {
  // ------- estado interno -------
  private genreMap = new Map<number, string>();
  private _entries = signal<LibraryEntry[]>(this.load());

  // Lista pública derivada (por si en el futuro quieres añadir filtros globales)
  entries = computed(() => this._entries());

  // Mapa id -> estado (consulta O(1) y totalmente reactivo)
  statusMap = computed(() => {
    const map = new Map<number, 'pending' | 'watched'>();
    for (const e of this._entries()) map.set(e.id, e.status);
    return map;
  });

  // Conveniencias de lectura para plantillas
  isPending = (id: number) => this.statusMap().get(id) === 'pending';
  isWatched = (id: number) => this.statusMap().get(id) === 'watched';

  constructor(private api: MovieApiService) {
    // Persistencia automática en localStorage cuando cambien las entradas
    effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._entries()));
    }, { allowSignalWrites: true });

    // Cargar nombres de géneros para mapear ids
    this.api.genres().subscribe(list => {
      this.genreMap = new Map(list.map(g => [g.id, g.name]));
    });
  }

  // ---------- helpers ----------
  private load(): LibraryEntry[] {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
    catch { return []; }
  }

  private posterUrl(path: string | null) {
    return path ? `${TMDB.imageBase}${path}` : null;
  }

  private genreNames(m: MovieApi): string[] {
    if (m.genres?.length) return m.genres.map(g => g.name);
    if (m.genre_ids?.length) return m.genre_ids.map(id => this.genreMap.get(id) || `#${id}`);
    return [];
  }

  // ---------- consultas ----------
  has(id: number) { return this._entries().some(e => e.id === id); }

  getById(id: number) {
    return this._entries().find(e => e.id === id) ?? null;
  }

  statusOf(id: number): 'pending' | 'watched' | null {
    const e = this.getById(id);
    return e ? e.status : null;
  }

  hasNotes(id: number) {
    const e = this.getById(id);
    return !!(e && (e.rating || (e.comments?.length ?? 0) > 0));
  }

  // ---------- setters de estado ----------
  setPending(id: number) {
    this._entries.update(list =>
      list.map(e => e.id === id ? { ...e, status: 'pending', updatedAt: Date.now() } : e)
    );
  }

  setWatched(id: number) {
    this._entries.update(list =>
      list.map(e => e.id === id ? { ...e, status: 'watched', updatedAt: Date.now() } : e)
    );
  }

  // ---------- acciones ----------
  addPending(m: MovieApi) {
    if (this.has(m.id)) return;
    const now = Date.now();
    this._entries.update(list => [
      ...list,
      {
        id: m.id,
        title: m.title,
        poster: this.posterUrl(m.poster_path),
        genres: this.genreNames(m),
        status: 'pending',
        rating: undefined,
        comments: [],
        addedAt: now,
        updatedAt: now
      }
    ]);
  }

  /** alias por compatibilidad con tu código previo */
  markWatched(id: number) { this.setWatched(id); }

  remove(id: number) {
    this._entries.update(list => list.filter(e => e.id !== id));
  }

  // ---------- valoración y comentarios ----------
  rate(id: number, stars: number) {
    const s = Math.max(1, Math.min(5, Math.round(stars)));
    this._entries.update(list =>
      list.map(e => e.id === id ? { ...e, rating: s, updatedAt: Date.now() } : e)
    );
  }

  addComment(id: number, text: string) {
    const t = text.trim();
    if (!t) return;
    this._entries.update(list =>
      list.map(e =>
        e.id === id
          ? { ...e, comments: [...(e.comments || []), t], updatedAt: Date.now() }
          : e
      )
    );
  }

  // ---------- toggles (opcional, pero muy útil en la UI) ----------
  /**
   * Si no existe: lo añade como pendiente.
   * Si estaba pendiente: lo quita.
   * Si estaba en vistas: lo mueve a pendiente.
   */
  togglePending(movieOrId: MovieApi | number) {
    const id = typeof movieOrId === 'number' ? movieOrId : movieOrId.id;
    const s = this.statusOf(id);
    if (!s) {
      if (typeof movieOrId !== 'number') this.addPending(movieOrId);
      return;
    }
    if (s === 'pending') this.remove(id);
    else if (s === 'watched') this.setPending(id);
  }

  /**
   * Si no existe: lo añade y lo marca como visto.
   * Si estaba pendiente: lo pasa a visto.
   * Si ya estaba visto: lo elimina.
   */
  toggleWatched(movieOrId: MovieApi | number) {
    const id = typeof movieOrId === 'number' ? movieOrId : movieOrId.id;
    const s = this.statusOf(id);
    if (!s) {
      if (typeof movieOrId !== 'number') { this.addPending(movieOrId); this.setWatched(id); }
      return;
    }
    if (s === 'pending') this.setWatched(id);
    else if (s === 'watched') this.remove(id);
  }

  // ---------- agrupado por género ----------
  byStatus(s: 'pending' | 'watched') {
    return this._entries().filter(e => e.status === s);
  }

  groupByGenre(s: 'pending' | 'watched') {
    const items = this.byStatus(s);
    const map = new Map<string, LibraryEntry[]>();
    for (const item of items) {
      const gs = item.genres.length ? item.genres : ['Sin género'];
      for (const g of gs) map.set(g, [...(map.get(g) || []), item]);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([genre, items]) => ({ genre, items }));
  }
}
