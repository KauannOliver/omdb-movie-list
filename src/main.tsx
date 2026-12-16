import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, Bookmark, Download, Film, Search, SlidersHorizontal, Upload, X } from 'lucide-react';
import { Discover, MovieCard, Poster, categories, featureFor } from './Catalog';
import { formatRating, type Movie } from './movie';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/dm-sans';
import './style.css';

type View = 'home' | 'list' | 'search' | keyof typeof categories;
const navigation = { home: 'Início', ...categories };
function currentView(): View {
  if (new URLSearchParams(location.search).get('q')) return 'search';
  const name = location.hash.slice(1);
  return name === 'films' || name === 'series' || name === 'list' ? name : 'home';
}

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
    const fields = { ...movie };
    for (const key of ['imdbRating', 'Plot', 'Actors', 'Genre', 'Runtime', 'totalSeasons']) {
      if (typeof fields[key] !== 'string') delete fields[key];
    }
    result.set(movie.imdbID, {
      ...fields,
      Year: typeof movie.Year === 'string' ? movie.Year : '—',
      Poster: typeof movie.Poster === 'string' ? movie.Poster : 'N/A',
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

function App() {
  const [form, setForm] = useState(readSearch);
  const [searchKey, setSearchKey] = useState(location.search);
  const [searchRun, setSearchRun] = useState(0);
  const [view, setView] = useState<View>(currentView);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchPanel = useRef<HTMLFormElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState('all');
  const [collectionQuery, setCollectionQuery] = useState('');
  const [list, setList] = useState(readList);
  const lastSaved = useRef(list);
  const [results, setResults] = useState<Movie[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(() => currentView() === 'search');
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
    if (lastSaved.current === list) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(list));
      lastSaved.current = list;
    }
    catch { setListMessage('Não foi possível salvar a lista neste navegador.'); }
  }, [list]);

  useEffect(() => {
    function restoreSearch() {
      setForm(readSearch());
      setSearchKey(location.search);
      setView(currentView());
      setSearchOpen(false);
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
      } catch {
        if (!controller.signal.aborted) {
          setSearchError('Não foi possível buscar agora. Tente novamente.');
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
    setView('search');
    setSearchOpen(false);
    window.scrollTo(0, 0);
  }

  function navigate(section: Exclude<View, 'search'>) {
    const next = section === 'home' ? '/' : '/#' + section;
    if (location.pathname + location.search + location.hash !== next) history.pushState({}, '', next);
    setView(section);
    setSearchOpen(false);
    setSearchKey('');
    setForm(readSearch());
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    if (searchOpen) titleInput.current?.focus();
    function shortcut(event: KeyboardEvent) {
      if (dialog.current?.open) return;
      if (event.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        searchButton.current?.focus();
      }
      if (event.key === '/' && !event.altKey && !event.metaKey && !event.ctrlKey &&
        !(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)) {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !searchPanel.current?.contains(event.target) &&
        !searchButton.current?.contains(event.target)) setSearchOpen(false);
    }
    window.addEventListener('keydown', shortcut);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      window.removeEventListener('keydown', shortcut);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [searchOpen]);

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
      [movie.Title, featureFor(movie.imdbID)?.title].some(title => title?.toLocaleLowerCase().includes(collectionQuery.trim().toLocaleLowerCase())))
    : results;
  const selectedSaved = list.some(movie => movie.imdbID === selected?.imdbID);
  const actions = { list, openDetails, toggle };
  const searching = view === 'search';
  const counts: Record<string, number> = {
    all: list.length,
    watch: list.filter(movie => movie.status === 'watch').length,
    watched: list.filter(movie => movie.status === 'watched').length,
    favorite: list.filter(movie => movie.favorite).length,
  };

  return <>
    <a className="skip-link" href="#main" onClick={event => {
      event.preventDefault();
      document.getElementById('main')?.focus();
    }}>Ir para o conteúdo</a>
    <header className={view === 'home' ? 'site-header overlay' : 'site-header'}>
      <div className="shell header-inner">
        <a className="brand" href="/" aria-label="Lume, início">
          <img src={mark} alt="" width="43" height="33" />Lume
        </a>
        <nav aria-label="Navegação principal">
          {Object.entries(navigation).map(([key, label]) => <button key={key}
            aria-current={view === key ? 'page' : undefined} onClick={() => navigate(key as keyof typeof navigation)}>
            {label}
          </button>)}
        </nav>
        <button ref={searchButton} className="search-trigger" aria-expanded={searchOpen} aria-label="Buscar filmes e séries"
          onClick={() => setSearchOpen(!searchOpen)}>
          <Search size={19} /><span>Buscar filmes e séries</span><kbd>/</kbd>
        </button>
        <button className="library" aria-current={collecting ? 'page' : undefined} onClick={() => navigate('list')}>
          <Bookmark size={19} /> Minha lista {list.length > 0 && <span className="count">{list.length}</span>}
        </button>
        {searchOpen && <form ref={searchPanel} role="search" className="search-panel"
          onBlur={event => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== searchButton.current) setSearchOpen(false);
          }}
          onSubmit={event => { event.preventDefault(); submitSearch(); }}>
          <label className="field"><Search size={20} />
            <input ref={titleInput} aria-label="Buscar título" placeholder="Nome do filme ou série" value={form.query}
              required maxLength={120} onChange={event => setForm({ ...form, query: event.target.value })} />
          </label>
          <div className="filters">
            <select aria-label="Tipo" value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}>
              <option value="">Todos</option><option value="movie">Filmes</option><option value="series">Séries</option>
            </select>
            <input aria-label="Ano de lançamento" placeholder="Ano" value={form.year} inputMode="numeric" maxLength={4}
              pattern="[0-9]{4}" onChange={event => setForm({ ...form, year: event.target.value.replace(/\D/g, '') })} />
            <button className="primary">Buscar</button>
          </div>
        </form>}
      </div>
    </header>

    <main id="main" tabIndex={-1}>
      {!collecting && !searching ? <Discover key={view} category={view} {...actions} /> :
      <section className="shell page" aria-busy={searching && loading}>
        <div className="section-head page-title">
          <h1>{collecting ? 'Minha lista' : <>Resultados para “{new URLSearchParams(searchKey).get('q')}”</>}</h1>
          {collecting ? <div className="actions">
            <input ref={importInput} hidden type="file" accept=".json,application/json" onChange={importList} />
            <button className="secondary" onClick={() => importInput.current?.click()}><Upload size={16} /> Importar</button>
            <button className="secondary" onClick={exportList}><Download size={16} /> Exportar</button>
          </div> : <button className="secondary" onClick={() => { searchButton.current?.focus(); setSearchOpen(true); }}>
            <SlidersHorizontal size={17} /> Ajustar busca
          </button>}
        </div>
        {collecting && <div className="collection-tools">
          <div className="tabs" role="group" aria-label="Filtrar minha lista">{filters.map(([value, label]) =>
            <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {label} <span>{counts[value]}</span>
            </button>)}</div>
          <label className="field"><Search size={18} />
            <input aria-label="Buscar na lista" placeholder="Buscar na lista" value={collectionQuery} onChange={event => setCollectionQuery(event.target.value)} />
          </label>
        </div>}
        {listMessage && <p className="notice" role="status">{listMessage}</p>}
        {searching && loading && <div className="grid skeleton" role="status" aria-label="Buscando títulos">
          {Array.from({ length: 10 }, (_, index) => <span key={index} />)}
        </div>}
        {searching && searchError && <p className="notice" role="alert">{searchError}</p>}
        {searching && !loading && !searchError && <p className="notice" role="status">{total} {total === 1 ? 'título encontrado' : 'títulos encontrados'}</p>}
        {shown.length === 0 && (collecting || (!loading && !searchError)) && <div className="empty">
          <Film size={32} />
          <h2>{collecting && !list.length ? 'Sua lista está vazia' : 'Nenhum título encontrado'}</h2>
          {collecting && !list.length
            ? <button className="primary" onClick={() => navigate('home')}>Explorar destaques</button>
            : <p>Ajuste os filtros ou tente outro título.</p>}
        </div>}
        {shown.length > 0 && <div className="grid">{shown.map(movie =>
          <MovieCard key={movie.imdbID} movie={movie} {...actions} update={collecting ? updateMovie : undefined} />)}
        </div>}

        {!collecting && pageCount > 1 && <nav className="pagination" aria-label="Páginas de resultados">
          <button className="secondary" disabled={page <= 1} onClick={() => changePage(page - 1)}><ArrowLeft size={16} aria-hidden="true" /> Anterior</button>
          <span>{page} de {pageCount}</span>
          <button className="secondary" disabled={page >= pageCount} onClick={() => changePage(page + 1)}>Próxima <ArrowRight size={16} aria-hidden="true" /></button>
        </nav>}
      </section>}
    </main>

    <footer className="shell">Dados e pôsteres fornecidos pela <a href="https://www.omdbapi.com/">OMDb</a>.</footer>
    <dialog onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }} className="dialog" ref={dialog} aria-labelledby="modal-title" onClose={closeDetails}>
      {selected && <div className="dialog-layout">
        <div className="modal-poster"><Poster key={selected.imdbID} movie={selected} /></div>
        <div className="dialog-info">
          <button className="icon close" type="button" aria-label="Fechar detalhes" autoFocus onClick={() => dialog.current?.close()}><X size={22} aria-hidden="true" /></button>
          <p className="metadata">{selected.Type === 'series' ? 'Série' : 'Filme'} · {selected.Year}</p>
          <h2 id="modal-title">{featureFor(selected.imdbID)?.title ?? selected.Title}</h2>
          <button className="primary" type="button" onClick={() => toggle(selected)}><Bookmark size={17} aria-hidden="true" />{selectedSaved ? 'Remover da lista' : 'Adicionar à minha lista'}</button>
          {detailLoading && <p role="status">Carregando detalhes…</p>}
          {detailError && <p role="alert">{detailError}</p>}
          {!detailLoading && !detailError && <>
            <p className="metadata">{formatRating(selected) ? `★ ${formatRating(selected)} IMDb` : 'Nota indisponível'}{selected.Runtime && selected.Runtime !== 'N/A' && ` · ${selected.Runtime}`}</p>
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
