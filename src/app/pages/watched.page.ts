import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LibraryService } from '../services/library.service';

type Entry = { id: number; title: string; poster: string | null; rating?: number };
type Group = { genre: string; items: Entry[] };

@Component({
  standalone: true,
  selector: 'app-watched',
  imports: [CommonModule],
  template: `
    <div class="container">
      <p class="empty" *ngIf="groups().length === 0">
        Todavía no has marcado películas como vistas.
      </p>

      <ng-container *ngFor="let g of groups(); trackBy: trackGenre">
        <section>
          <h2 class="h2">{{ g.genre }}</h2>

          <ul class="lib-list">
            <li class="lib-card" *ngFor="let e of g.items; trackBy: trackId">
              <div class="poster">
                <img *ngIf="e.poster" [src]="e.poster!" [alt]="e.title" />
              </div>

              <h4 class="title" [title]="e.title">{{ e.title }}</h4>
              <div class="pill watched">Vista ✓</div>

              <!-- rating solo en Vistas -->
              <div class="ml-rating">
                <button *ngFor="let n of stars"
                        class="ml-star"
                        [class.ml-active]="(e.rating ?? 0) >= n"
                        (click)="rate(e.id, n)"
                        aria-label="Valorar {{n}} de 5">★</button>
                <span class="ml-rating-count">{{ e.rating ?? 0 }}/5</span>
              </div>

              <div class="actions">
                <button type="button"
                        class="btn--chip is-pending"
                        (click)="setPending(e.id)">
                  Mover a pendiente
                </button>

                <button type="button"
                        class="btn--chip"
                        (click)="remove(e.id)">
                  Quitar
                </button>

                <button type="button"
                        class="btn--link"
                        (click)="openDetail(e.id)">
                  Detalle
                </button>
              </div>
            </li>
          </ul>
        </section>
      </ng-container>
    </div>
  `
})
export class WatchedPage {
  private lib = inject(LibraryService);
  private router = inject(Router);

  stars = [1, 2, 3, 4, 5];

  /** Leemos el signal para reactividad en caliente. */
  groups = computed<Group[]>(() => {
    this.lib.entries();                  // dependencia al signal
    return this.lib.groupByGenre('watched') as Group[];
  });

  // trackBy
  trackGenre = (_: number, g: Group) => g.genre;
  trackId    = (_: number, e: Entry) => e.id;

  rate(id: number, n: number) { this.lib.rate(id, n); }
  setPending(id: number)      { this.lib.setPending(id); }
  remove(id: number)          { this.lib.remove(id); }
  openDetail(id: number)      { this.router.navigate(['/movie', id]); }
}
