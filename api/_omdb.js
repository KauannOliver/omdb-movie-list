const respond = (res, status, body) => res.status(status).json(body);
export async function omdb(req, res, mode) {
  if (req.method !== 'GET') return respond(res, 405, { error: 'Método não permitido.' });
  if (!process.env.OMDB_API_KEY) return respond(res, 503, { error: 'Serviço de busca não configurado.' });
  const { q = '', type = '', year = '', page = '1', id = '' } = req.query;
  if (mode === 'search' && (typeof q !== 'string' || !q.trim() || q.length > 120 || !['', 'movie', 'series'].includes(type) || (year && !/^\d{4}$/.test(year)) || !/^([1-9]|[1-9]\d|100)$/.test(page))) return respond(res, 400, { error: 'Parâmetros de busca inválidos.' });
  if (mode === 'title' && (typeof id !== 'string' || !/^tt\d{7,8}$/.test(id))) return respond(res, 400, { error: 'Título inválido.' });
  const params = new URLSearchParams({ apikey: process.env.OMDB_API_KEY });
  if (mode === 'search') { params.set('s', q.trim()); params.set('page', page); if (type) params.set('type', type); if (year) params.set('y', year); }
  else { params.set('i', id); params.set('plot', 'full'); }
  try {
    const response = await fetch(`https://www.omdbapi.com/?${params}`, { signal: AbortSignal.timeout(5000) });
    const data = await response.json();
    if (!response.ok) return respond(res, 502, { error: 'Serviço de filmes indisponível.' });
    if (data.Response === 'False') {
      if (/not found/i.test(data.Error)) return respond(res, 200, mode === 'search' ? { items: [], total: 0, page: Number(page) } : { error: 'Título não encontrado.' });
      return respond(res, 503, { error: 'Busca indisponível ou limite de consultas atingido.' });
    }
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return respond(res, 200, mode === 'search' ? { items: data.Search, total: Number(data.totalResults), page: Number(page) } : data);
  } catch { return respond(res, 502, { error: 'Não foi possível consultar filmes agora.' }); }
}
