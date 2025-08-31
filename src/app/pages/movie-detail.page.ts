import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MovieApiService } from '../services/movie-api.service';
import { LibraryService } from '../services/library.service';
import { MovieApi } from '../models/movie.model';

@Component({
  standalone: true,
  selector: 'app-movie-detail',
  imports: [CommonModule],
  template: `
    <div class="ml-container">
      @if (apiMovie()) {
        <article class="detail">
          <img class="poster"
               *ngIf="apiMovie()!.poster_path"
               [src]="img(apiMovie()!.poster_path!)"
               [alt]="apiMovie()!.title" />

          <div>
            <h2 style="margin:0 0 6px">{{ apiMovie()!.title }}</h2>
            <p style="margin:0 0 12px; color:#a2adbd">{{ apiMovie()!.overview }}</p>

            <div class="actions">
              <button class="ml-btn ml-btn--ghost" (click)="addPending()">Pendiente</button>
              <button class="ml-btn ml-btn--primary" (click)="markWatched()">Vista</button>
            </div>

            @if (entry()) {
              <section class="ml-comments">
                <h3>Comentarios</h3>
                <ul class="ml-comment-list">
                  @for (c of comments(); track $index) {
                    <li>{{ c }}</li>
                  }
                </ul>

                <form class="ml-comment-form" (submit)="addComment($event)">
                  <textarea class="ml-input" name="text" rows="3" placeholder="Escribe tu opinión..."></textarea>
                  <button class="ml-btn ml-btn--primary" type="submit">Guardar comentario</button>
                </form>
              </section>
            }
          </div>
        </article>
      } @else {
        <p>Cargando…</p>
      }
    </div>
  `
})
export class MovieDetailPage {
  private route = inject(ActivatedRoute);
  private api   = inject(MovieApiService);
  private lib   = inject(LibraryService);

  id = Number(this.route.snapshot.paramMap.get('id'));
  apiMovie = signal<MovieApi | null>(null);

  // entrada en la librería para esta película (si existe)
  entry = computed(() => this.lib.entries().find(e => e.id === this.id) || null);
  comments = computed(() => this.entry()?.comments ?? []);

  constructor() {
    this.api.details(this.id).subscribe(m => this.apiMovie.set(m));
  }

  img(path: string){ return this.api.imageBase + path; }

  addPending(){
    const m = this.apiMovie();
    if (!m) return;
    // añade solo si no existe
    if (!this.entry()) this.lib.addPending(m);
  }

  markWatched(){
    const m = this.apiMovie();
    if (!m) return;
    // asegúrate de que está en librería y márcala vista
    if (!this.entry()) this.lib.addPending(m);
    this.lib.setWatched(m.id);
  }

  addComment(ev: SubmitEvent){
    ev.preventDefault();
    const form = ev.target as HTMLFormElement;
    const text = (new FormData(form).get('text') as string || '').trim();
    if (text) this.lib.addComment(this.id, text);
    form.reset();
  }
}
