# K1 Cinema

Catálogo de filmes e séries com busca OMDb e coleção salva no navegador. Busque títulos, consulte detalhes, marque como assistido ou favorito e exporte sua lista em JSON.

## Desenvolvimento

Instale as dependências com `npm install`. Configure `OMDB_API_KEY` no ambiente e execute o projeto com a Vercel CLI usando `vercel dev`, que também disponibiliza as funções em `api/`. A chave pode ser obtida em https://www.omdbapi.com/apikey.aspx. Execute `npm run build` para verificar tipos e gerar a versão de produção.

A lista antiga é lida automaticamente quando disponível na mesma origem. Use exportação e importação para transportar listas entre endereços. Dados e imagens de títulos são fornecidos pela OMDb, sujeitos aos seus termos de uso.
