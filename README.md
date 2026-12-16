# Lume

Catálogo de filmes e séries com busca OMDb e coleção salva no navegador. Busque títulos, consulte detalhes, marque como assistido ou favorito e exporte sua lista em JSON.

[Abrir a Lume](https://k1-omdb-movie.vercel.app/). Use a lupa ou a tecla `/` para pesquisar. Em Início, deslize sobre o destaque ou use as setas para trocar de filme.

## Seleção editorial

As fileiras em `src/catalog.json` usam dados e pôsteres da [OMDb](https://www.omdbapi.com/) consultados em 16/12/2026. Os destaques usam imagens panorâmicas do MetaHub (`https://images.metahub.space/background/medium/{imdbID}/img`). A busca e os detalhes consultam a API em tempo de uso. A seleção local inclui 43 títulos.

## Desenvolvimento

Instale as dependências com `npm install`. Configure `OMDB_API_KEY` no ambiente e execute o projeto com a Vercel CLI usando `vercel dev`, que também disponibiliza as funções em `api/`. A chave pode ser obtida em https://www.omdbapi.com/apikey.aspx. Execute `npm run build` para verificar tipos e gerar a versão de produção.

A lista antiga é lida automaticamente quando disponível na mesma origem. Use exportação e importação para transportar listas entre endereços. Dados e imagens de títulos são fornecidos pela OMDb, sujeitos aos seus termos de uso.
