# Verificação 0003

Em 16/12/2026, o build TypeScript e Vite passou com avisos do empacotador sobre diretivas do lucide-react. Testes no Chromium com Playwright e API simulada, em perfil separado.

| Critério | Evidência |
| --- | --- |
| R1 | Revisão de capturas em 320, 390, 768, 1440 e 1920 px, sem rolagem horizontal da página. Monograma no cabeçalho. |
| R2 | Imagem inicial decodificada. Destaque anterior e seguinte, gesto horizontal simulado, fileira de pôsteres e navegação de categorias exercitados. |
| R3 | Busca com atalho, formato, ano e paginação. Detalhes por teclado, Escape e foco restaurado. Salvar, assistir, favoritar, recarregar, exportar, remover e importar. Lista legada lida e atualizada. |
| AB-01 e AB-02 | Marcação importada exibida como texto. Busca lenta substituída sem sobrescrever o resultado atual. |
| R4 | Axe com regras A e AA de WCAG 2.0 e 2.1 em início, detalhes e coleção. Nenhuma violação detectada após correção dos nomes acessíveis dos cards. |

A curadoria estática contém 43 registros. Os cinco destaques usam arquivos WebP locais e as fontes são empacotadas com a aplicação.
