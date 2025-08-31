export interface MovieApi {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  release_date?: string;
}

export interface LibraryEntry {
  id: number;
  title: string;
  poster: string | null;
  genres: string[];
  status: 'pending' | 'watched';
  rating?: number;
  comments?: string[];
  addedAt: number;
  updatedAt: number;
}
