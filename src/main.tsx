import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, Bookmark, Download, Film, Heart, Search, Upload, X } from 'lucide-react';
import './style.css';

type Movie = {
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

const storageKey = 'k1-movies-v1';
const mark = '/brand/k1-mark.webp';
const filters = [['all', 'Todos'], ['watch', 'A assistir'], ['watched', 'Assistidos'], ['favorite', 'Favoritos']];

function parseList(value: string): Movie[] {
  const items: unknown = JSON.parse(value);
  if (!Array.isArray(items)) throw new Error('Lista inválida');
  const result = new Map<string, Movie>();
  for (const movie of items) {
    if (!movie || typeof movie.imdbID !== 'string' || typeof movie.Title !== 'string') continue;
    if (result.has(movie.imdbID)) continue;
    result.set(movie.imdbID, {
      ...movie,
      status: movie.status === 'watched' ? 'watched' : 'watch',
      favorite: Boolean(movie.favorite),
    });
  }
  if (items.length && !result.size) throw new Error('Lista inválida');
  return [...result.values()];
}

function readList() {
  try {
    return parseList(localStorage.getItem(storageKey) ?? localStorage.getItem('movieList') ?? '[]');
  } catch {
    return [];
  }
}

function readSearch() {
  const params = new URLSearchParams(location.search);
  return { query: params.get('q') ?? '', type: params.get('type') ?? '', year: params.get('year') ?? '' };
}

function Brand() {
  return <a className="brand" href="/" aria-label="K1 Cinema, início">
    <img src={mark} alt="" width="46" height="35" />
    <span>K1 <span>CINEMA</span></span>
  </a>;
}

function Poster({ movie }: { movie: Movie }) {
  return <>
    <Film className="poster-placeholder" size={34} aria-hidden="true" />
    {movie.Poster && movie.Poster !== 'N/A' && <img
      src={movie.Poster}
      alt=""
      loading="lazy"
      onError={event => { event.currentTarget.hidden = true; }}
    />}
  </>;
}

function App() {
  const [form, setForm] = useState(readSearch);
  const [searchKey, setSearchKey] = useState(location.search);
  const [searchRun, setSearchRun] = useState(0);
  const [view, setView] = useState<'discover' | 'list'>('discover');
  const [filter, setFilter] = useState('all');
  const [collectionQuery, setCollectionQuery] = useState('');
  const [list, setList] = useState(readList);
  const [results, setResults] = useState<Movie[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [listMessage, setListMessage] = useState('');
  const [selected, setSelected] = useState<Movie | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const detailRequest = useRef<AbortController | null>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const page = Number(new URLSearchParams(searchKey).get('page')) || 1;
  const pageCount = Math.min(100, Math.ceil(total / 10));

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(list)); }
    catch { setListMessage('Não foi possível salvar a lista neste navegador.'); }
  }, [list]);

  useEffect(() => {
    function restoreSearch() {
      setForm(readSearch());
      setSearchKey(location.search);
      setView('discover');
    }
    window.addEventListener('popstate', restoreSearch);
    return () => window.removeEventListener('popstate', restoreSearch);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(searchKey);
    if (!params.get('q')) {
      setResults([]);
      setTotal(0);
      setLoading(false);
      setSearchError('');
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setSearchError('');
    setResults([]);
    setTotal(0);
    async function loadResults() {
      try {
        const response = await fetch('/api/search?' + params, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        if (controller.signal.aborted) return;
        setResults(data.items);
        setTotal(data.total);
      } catch (error) {
        if (!controller.signal.aborted) {
          setSearchError(error instanceof Error ? error.message : 'Não foi possível buscar agora.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadResults();
    return () => controller.abort();
  }, [searchKey, searchRun]);

  const hasSelection = selected !== null;
  useEffect(() => {
    if (hasSelection && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [hasSelection]);

  function submitSearch(term = form.query) {
    const query = term.trim();
    if (!query) {
      titleInput.current?.focus();
      return;
    }
    const params = new URLSearchParams({ q: query, page: '1' });
    if (form.type) params.set('type', form.type);
    if (form.year) params.set('year', form.year);
    setForm({ ...form, query });
    navigateSearch(params);
  }

  function navigateSearch(params: URLSearchParams) {
    const next = '?' + params;
    if (next !== location.search) history.pushState({}, '', next);
    setSearchKey(next);
    setSearchRun(run => run + 1);
    setView('discover');
  }

  function changePage(next: number) {
    const params = new URLSearchParams(searchKey);
    params.set('page', String(next));
    navigateSearch(params);
  }

  async function openDetails(movie: Movie, button: HTMLButtonElement) {
    detailRequest.current?.abort();
    const request = new AbortController();
    detailRequest.current = request;
    opener.current = button;
    setSelected(movie);
    setDetailLoading(true);
    setDetailError('');
    try {
      const response = await fetch('/api/title?id=' + encodeURIComponent(movie.imdbID), { signal: request.signal });
      const data = await response.json();
      if (!response.ok || data.error) throw new Error();
      if (!request.signal.aborted) setSelected({ ...movie, ...data });
    } catch {
      if (!request.signal.aborted) setDetailError('Detalhes indisponíveis no momento.');
    } finally {
      if (!request.signal.aborted) setDetailLoading(false);
    }
  }

  function closeDetails() {
    detailRequest.current?.abort();
    setSelected(null);
    opener.current?.focus();
  }

  function toggle(movie: Movie) {
    setList(current => current.some(item => item.imdbID === movie.imdbID)
      ? current.filter(item => item.imdbID !== movie.imdbID)
      : [...current, { ...movie, status: 'watch', favorite: false }]);
  }

  function updateMovie(id: string, changes: Partial<Movie>) {
    setList(current => current.map(movie => movie.imdbID === id ? { ...movie, ...changes } : movie));
  }

  function exportList() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'minha-lista.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importList(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try {
      const incoming = parseList(await file.text());
      setList(current => {
        const ids = new Set(current.map(movie => movie.imdbID));
        return [...current, ...incoming.filter(movie => !ids.has(movie.imdbID))];
      });
      setListMessage('Lista importada.');
    } catch {
      setListMessage('Arquivo de lista inválido.');
    }
  }

  const collecting = view === 'list';
  const shown = collecting
    ? list.filter(movie =>
      (filter === 'all' || (filter === 'favorite' ? movie.favorite : filter === movie.status)) &&
      movie.Title.toLocaleLowerCase().includes(collectionQuery.trim().toLocaleLowerCase()))
    : results;
  const selectedSaved = list.some(movie => movie.imdbID === selected?.imdbID);

  return <>
    <a className="skip-link" href="#main">Ir para o conteúdo</a>
    <header className="site-header">
      <div className="shell header-inner">
        <Brand />
        <nav aria-label="Navegação principal">
          <button type="button" aria-current={!collecting ? 'page' : undefined} onClick={() => setView('discover')}>Explorar</button>
          <button type="button" aria-current={collecting ? 'page' : undefined} onClick={() => setView('list')}>
            <Bookmark size={16} aria-hidden="true" /> Minha lista <span className="count">{list.length}</span>
          </button>
        </nav>
      </div>
    </header>

    <main id="main" className="shell">
      {!collecting && <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">Seu próximo <em>filme favorito.</em></h1>
          <p>Descubra filmes e séries e guarde na sua lista o que você quer assistir.</p>
          <form onSubmit={event => { event.preventDefault(); submitSearch(); }}>
            <div className="search">
              <Search size={20} aria-hidden="true" />
              <input ref={titleInput} aria-label="Buscar título" placeholder="Nome do filme ou série" value={form.query}
                required maxLength={120} onChange={event => setForm({ ...form, query: event.target.value })} />
              <button className="primary" type="submit">Buscar <ArrowRight size={17} aria-hidden="true" /></button>
            </div>
            <div className="filters">
              <label>Tipo <select value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}>
                <option value="">Todos</option><option value="movie">Filmes</option><option value="series">Séries</option>
              </select></label>
              <label>Ano <input aria-label="Ano de lançamento" placeholder="Ex. 2024" value={form.year} inputMode="numeric"
                maxLength={4} pattern="[0-9]{4}" onChange={event => setForm({ ...form, year: event.target.value.replace(/\D/g, '') })} /></label>
            </div>
          </form>
          <div className="suggestions"><span>Experimente</span>{['Batman', 'Star Wars', 'The Office'].map(title =>
            <button type="button" key={title} onClick={() => submitSearch(title)}>{title}</button>)}</div>
        </div>
        <div className="hero-art" aria-hidden="true"><img src={mark} alt="" width="560" height="423" /></div>
      </section>}

      <section className={collecting ? 'content collection' : 'content'} aria-busy={!collecting && loading}>
        <div className="section-head">
          <div>
            {collecting ? <h1>Minha lista</h1> : <h2>{searchKey ? 'Resultados da busca' : 'Explore o catálogo'}</h2>}
            {collecting && <p>{list.length} {list.length === 1 ? 'título salvo' : 'títulos salvos'}</p>}
            {!collecting && searchKey && !loading && !searchError && <p>{total} {total === 1 ? 'título encontrado' : 'títulos encontrados'}</p>}
          </div>
          {collecting && <div className="actions">
            <input ref={importInput} hidden type="file" accept=".json,application/json" onChange={importList} />
            <button className="secondary" type="button" onClick={() => importInput.current?.click()}><Upload size={16} aria-hidden="true" /> Importar</button>
            <button className="secondary" type="button" onClick={exportList}><Download size={16} aria-hidden="true" /> Exportar</button>
          </div>}
        </div>
        {collecting && <div className="collection-tools">
          <div className="tabs" role="group" aria-label="Filtrar minha lista">{filters.map(([value, label]) =>
            <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div>
          <label className="collection-search"><Search size={18} aria-hidden="true" />
            <input aria-label="Buscar na lista" placeholder="Buscar na lista" value={collectionQuery} onChange={event => setCollectionQuery(event.target.value)} />
          </label>
        </div>}

        {collecting && <p className="notice" role="status">{listMessage}</p>}
        {!collecting && loading && <p className="notice" role="status">Buscando títulos…</p>}
        {!collecting && searchError && <p className="notice" role="alert">{searchError}</p>}
        {shown.length === 0 && (collecting || (!loading && !searchError)) && <div className="empty">
          <Film size={31} aria-hidden="true" />
          <h3>{collecting ? (list.length ? 'Nenhum título neste filtro' : 'Sua lista está vazia') : (searchKey ? 'Nenhum título encontrado' : 'Encontre seu próximo filme ou série')}</h3>
          <p>{collecting ? (list.length ? 'Ajuste os filtros ou o texto da busca.' : 'Salve títulos em Explorar para encontrá-los aqui.') : (searchKey ? 'Tente outro título ou ajuste os filtros.' : 'Busque pelo nome ou escolha uma sugestão.')}</p>
        </div>}

        {shown.length > 0 && <div className="grid">{shown.map(movie => {
          const saved = list.find(item => item.imdbID === movie.imdbID);
          return <article className="card" key={movie.imdbID}>
            <button className="poster" type="button" onClick={event => void openDetails(movie, event.currentTarget)} aria-label={`Ver detalhes de ${movie.Title}`}>
              <Poster movie={movie} /><span className="poster-overlay">Detalhes <ArrowRight size={15} aria-hidden="true" /></span>
            </button>
            <div className="card-info">
              <div><h3>{movie.Title}</h3><p>{movie.Year} · {movie.Type === 'series' ? 'Série' : 'Filme'}</p></div>
              <button className="icon-button" type="button" onClick={() => toggle(movie)}
                aria-label={saved ? `Remover ${movie.Title} da lista` : `Salvar ${movie.Title} na lista`}>
                <Bookmark size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </div>
            {saved && collecting && <div className="card-tools">
              <button type="button" aria-pressed={saved.status === 'watched'} onClick={() => updateMovie(movie.imdbID, { status: saved.status === 'watched' ? 'watch' : 'watched' })}>
                {saved.status === 'watched' ? 'Assistido' : 'A assistir'}
              </button>
              <button className="icon-button" type="button" aria-label={`Favoritar ${movie.Title}`} aria-pressed={saved.favorite} onClick={() => updateMovie(movie.imdbID, { favorite: !saved.favorite })}>
                <Heart size={18} fill={saved.favorite ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </div>}
          </article>;
        })}</div>}

        {!collecting && pageCount > 1 && <nav className="pagination" aria-label="Páginas de resultados">
          <button className="secondary" disabled={page <= 1} onClick={() => changePage(page - 1)}><ArrowLeft size={16} aria-hidden="true" /> Anterior</button>
          <span>{page} de {pageCount}</span>
          <button className="secondary" disabled={page >= pageCount} onClick={() => changePage(page + 1)}>Próxima <ArrowRight size={16} aria-hidden="true" /></button>
        </nav>}
      </section>
    </main>

    <footer className="site-footer"><div className="shell footer-inner"><Brand /><span>Dados de filmes e séries fornecidos pela <a href="https://www.omdbapi.com/">OMDb</a>.</span></div></footer>

    <dialog className="dialog" ref={dialog} aria-labelledby="modal-title" onClose={closeDetails}>
      {selected && <div className="dialog-layout">
        <div className="modal-poster"><Poster movie={selected} /></div>
        <div className="dialog-info">
          <button className="icon-button close" type="button" aria-label="Fechar detalhes" autoFocus onClick={() => dialog.current?.close()}><X size={22} aria-hidden="true" /></button>
          <p className="metadata">{selected.Type === 'series' ? 'Série' : 'Filme'} · {selected.Year}</p>
          <h2 id="modal-title">{selected.Title}</h2>
          <button className="primary" type="button" onClick={() => toggle(selected)}><Bookmark size={17} aria-hidden="true" />{selectedSaved ? 'Remover da lista' : 'Adicionar à minha lista'}</button>
          {detailLoading && <p role="status">Carregando detalhes…</p>}
          {detailError && <p role="alert">{detailError}</p>}
          {!detailLoading && !detailError && <>
            <p className="metadata">{selected.imdbRating && selected.imdbRating !== 'N/A' ? `★ ${selected.imdbRating} IMDb` : 'Nota indisponível'}{selected.Runtime && selected.Runtime !== 'N/A' && ` · ${selected.Runtime}`}</p>
            <p>{selected.Plot && selected.Plot !== 'N/A' ? selected.Plot : 'Sinopse indisponível.'}</p>
            <dl>
              {selected.Genre && selected.Genre !== 'N/A' && <div><dt>Gênero</dt><dd>{selected.Genre}</dd></div>}
              {selected.Actors && selected.Actors !== 'N/A' && <div><dt>Elenco</dt><dd>{selected.Actors}</dd></div>}
              {selected.totalSeasons && selected.totalSeasons !== 'N/A' && <div><dt>Temporadas</dt><dd>{selected.totalSeasons}</dd></div>}
            </dl>
          </>}
        </div>
      </div>}
    </dialog>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
