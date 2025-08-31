import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LibraryService } from '../services/library.service';

type Group = { genre: string; items: Array<{ id: number; title: string; poster: string | null }> };

@Component({
  standalone: true,
  selector: 'app-pending',
  imports: [CommonModule],
  template: `
    <div class="container">
      <p class="empty" *ngIf="groups().length === 0">No tienes películas pendientes.</p>

      <ng-container *ngFor="let g of groups(); trackBy: trackGenre">
        <section>
          <h2 class="h2">{{ g.genre }}</h2>

          <ul class="lib-list">
            <li class="lib-card" *ngFor="let e of g.items; trackBy: trackId">
              <div class="poster">
                <img *ngIf="e.poster" [src]="e.poster!" [alt]="e.title" />
              </div>

              <h4 class="title" [title]="e.title">{{ e.title }}</h4>
              <div class="pill pending">Pendiente ✓</div>

              <div class="actions">
                <button type="button"
                        class="btn--chip is-watched"
                        (click)="setWatched(e.id)">
                  Marcar vista
                </button>

                <button type="button"
                        class="btn--chip"
                        (click)="remove(e.id)">
                  Eliminar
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
export class PendingPage {
  private lib = inject(LibraryService);
  private router = inject(Router);

  /** Leemos el signal para reactividad en caliente. */
  groups = computed<Group[]>(() => {
    this.lib.entries();                 // dependencia al signal
    return this.lib.groupByGenre('pending') as Group[];
  });

  // trackBy para no re-renderizar de más
  trackGenre = (_: number, g: Group) => g.genre;
  trackId    = (_: number, e: { id: number }) => e.id;

  setWatched(id: number) { this.lib.setWatched(id); }
  remove(id: number)     { this.lib.remove(id); }
  openDetail(id: number) { this.router.navigate(['/movie', id]); }
}
