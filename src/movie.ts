export type Movie = {
  imdbID: string;
  Title: string;
  Year: string;
  Poster: string;
  Type?: string;
  Plot?: string;
  Actors?: string;
  Genre?: string;
  Runtime?: string;
  imdbRating?: string;
  totalSeasons?: string;
  status?: 'watch' | 'watched';
  favorite?: boolean;
};


export function formatRating(movie: Movie) {
  return movie.imdbRating && movie.imdbRating !== 'N/A' ? movie.imdbRating.replace('.', ',') : null;
}
