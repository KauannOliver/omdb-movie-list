import { useRef, useState } from 'react';
import { Bookmark, Check, ChevronLeft, ChevronRight, Film, Heart, Info, Plus, Star } from 'lucide-react';
import catalog from './catalog.json';
import { formatRating, type Movie } from './movie';

export const categories = {
  films: 'Filmes',
  series: 'Séries',
};

const features = [
  {
    id: 'tt0816692', title: 'Interestelar', duration: '2h 49min', genre: 'Ficção científica',
    summary: 'Com a Terra à beira do colapso, um piloto deixa a família para atravessar um buraco de minhoca em busca de um novo lar para a humanidade.',
  },
  {
    id: 'tt15239678', title: 'Duna: Parte Dois', duration: '2h 46min', genre: 'Aventura',
    summary: 'Entre as dunas de Arrakis, Paul Atreides se une a Chani e aos Fremen enquanto tenta impedir o futuro que viu em seus sonhos.',
  },
  {
    id: 'tt1856101', title: 'Blade Runner 2049', duration: '2h 44min', genre: 'Ficção científica',
    summary: 'Ao investigar um segredo enterrado há décadas, o agente K parte em busca de um antigo caçador de replicantes desaparecido.',
  },
  {
    id: 'tt0468569', title: 'O Cavaleiro das Trevas', duration: '2h 32min', genre: 'Ação',
    summary: 'Um criminoso conhecido como Coringa transforma Gotham em um jogo de escolhas impossíveis para Batman e seus aliados.',
  },
  {
    id: 'tt1375666', title: 'A Origem', duration: '2h 28min', genre: 'Suspense',
    summary: 'Um especialista em invadir sonhos recebe uma proposta para voltar para casa. Sua missão é plantar uma ideia na mente de um herdeiro.',
  },
].map(feature => ({
  ...feature,
  movie: catalog.flatMap(row => row.movies).find(movie => movie.imdbID === feature.id)!,
  image: '/art/hero-' + feature.id.slice(2) + '.webp',
}));

export function featureFor(id: string) {
  return features.find(feature => feature.id === id);
}

export type MovieActions = {
  list: Movie[];
  openDetails: (movie: Movie, button: HTMLButtonElement) => void;
  toggle: (movie: Movie) => void;
};

export function Poster({ movie }: { movie: Movie }) {
  const [broken, setBroken] = useState(false);
  return <>
    <Film size={34} aria-hidden="true" />
    {!broken && movie.Poster && movie.Poster !== 'N/A' && <img
      src={movie.Poster} alt="" loading="lazy" onError={() => setBroken(true)} />}
  </>;
}

export function MovieCard({ movie, list, openDetails, toggle, update }: MovieActions & {
  movie: Movie;
  update?: (id: string, changes: Partial<Movie>) => void;
}) {
  const saved = list.find(item => item.imdbID === movie.imdbID);
  const title = featureFor(movie.imdbID)?.title ?? movie.Title;
  const rating = formatRating(movie);

  return <article className="card">
    <button className="open-card" onClick={event => openDetails(movie, event.currentTarget)}
      aria-label={`Ver detalhes de ${title}`}>
      <span className="poster"><Poster movie={movie} /></span>
      <span className="card-title">{title}</span>
    </button>
    <span className="card-meta">
      {movie.Year} · {movie.Type === 'series' ? 'Série' : 'Filme'}
      {rating && <span className="rating"><Star size={13} fill="currentColor" aria-hidden="true" /> {rating}</span>}
    </span>
    <button className="icon save" onClick={() => toggle(movie)} aria-pressed={!!saved}
      aria-label={saved ? `Remover ${title} da lista` : `Salvar ${title} na lista`}>
      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
    {saved && update && <div className="card-tools">
      <button aria-pressed={saved.status === 'watched'} onClick={() =>
        update(movie.imdbID, { status: saved.status === 'watched' ? 'watch' : 'watched' })}>
        {saved.status === 'watched' ? <><Check size={15} /> Assistido</> : 'A assistir'}
      </button>
      <button className="icon" aria-label={`Favoritar ${title}`} aria-pressed={saved.favorite}
        onClick={() => update(movie.imdbID, { favorite: !saved.favorite })}>
        <Heart size={18} fill={saved.favorite ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
    </div>}
  </article>;
}

function Spotlight({ list, toggle, openDetails }: MovieActions) {
  const [index, setIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const feature = features[index];
  const { movie } = feature;
  const saved = list.some(item => item.imdbID === movie.imdbID);
  function step(direction: number) {
    setIndex(current => (current + direction + features.length) % features.length);
  }

  return <section className="spotlight" aria-label="Destaques" aria-roledescription="carrossel"
    onTouchStart={event => {
      const touch = event.touches[0];
      touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
    }}
    onTouchEnd={event => {
      const start = touchStart.current;
      touchStart.current = null;
      if (!start) return;
      const touch = event.changedTouches[0];
      const distance = touch.clientX - start.x;
      if (Math.abs(distance) > Math.max(55, Math.abs(touch.clientY - start.y) * 1.5)) step(distance < 0 ? 1 : -1);
    }}>
    <div className={index === 0 ? 'panorama first' : 'panorama'} key={movie.imdbID}>
      <img src={feature.image} fetchPriority="high" alt="" />
    </div>
    <div className="shell feature-inner">
      <div className="feature-copy" aria-live="polite" aria-atomic="true">
        <div className="eyebrow">Em destaque</div>
        <h1 className={feature.title.length > 14 ? 'long-title' : ''}>{feature.title}</h1>
        <div className="feature-meta">
          <span className="rating"><Star size={17} fill="currentColor" aria-hidden="true" /> {formatRating(movie)}</span>
          <span>{movie.Year}</span><span>{feature.duration}</span><span>{feature.genre}</span>
        </div>
        <p>{feature.summary}</p>
      </div>
      <div className="feature-actions">
        <button className="primary" onClick={event => openDetails(movie, event.currentTarget)}><Info size={19} /> Ver detalhes</button>
        <button className="secondary" aria-pressed={saved} onClick={() => toggle(movie)}>
          {saved ? <><Check size={20} /> Na minha lista</> : <><Plus size={20} /> Minha lista</>}
        </button>
      </div>
      <div className="slide-controls">
        <button className="icon" aria-label="Destaque anterior" onClick={() => step(-1)}><ChevronLeft /></button>
        <div className="dots">
          {features.map((item, number) => <button key={item.id} aria-label={`Mostrar ${item.title}`}
            aria-current={index === number ? 'true' : undefined} onClick={() => setIndex(number)} />)}
        </div>
        <button className="icon" aria-label="Próximo destaque" onClick={() => step(1)}><ChevronRight /></button>
      </div>
    </div>
  </section>;
}

function Shelf({ row, ...actions }: MovieActions & { row: typeof catalog[number] }) {
  const track = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  function slide(direction: number) {
    const node = track.current;
    if (node) node.scrollBy({ left: direction * node.clientWidth * 0.85 });
  }

  return <section className="shelf" aria-label={row.name}>
    <div className="section-head">
      <h2>{row.name}</h2>
      <div className="arrows">
        <button className="icon" disabled={atStart} aria-label={`Voltar em ${row.name}`} onClick={() => slide(-1)}><ChevronLeft /></button>
        <button className="icon" disabled={atEnd} aria-label={`Avançar em ${row.name}`} onClick={() => slide(1)}><ChevronRight /></button>
      </div>
    </div>
    <div className="track" ref={track} onScroll={({ currentTarget }) => {
      setAtStart(currentTarget.scrollLeft <= 1);
      setAtEnd(currentTarget.scrollLeft + currentTarget.clientWidth >= currentTarget.scrollWidth - 1);
    }}>
      {row.movies.map(movie => <MovieCard key={movie.imdbID} movie={movie} {...actions} />)}
    </div>
  </section>;
}

export function Discover({ category, ...actions }: MovieActions & { category: keyof typeof categories | 'home' }) {
  if (category !== 'home') {
    const movies = catalog.flatMap(row => row.movies).filter(movie => movie.Type === (category === 'series' ? 'series' : 'movie'));
    return <section className="shell page">
      <h1>{categories[category]}</h1>
      <div className="grid">{movies.map(movie => <MovieCard key={movie.imdbID} movie={movie} {...actions} />)}</div>
    </section>;
  }
  return <>
    <Spotlight {...actions} />
    <div className="shell shelves">{catalog.map(row => <Shelf key={row.name} row={row} {...actions} />)}</div>
  </>;
}
