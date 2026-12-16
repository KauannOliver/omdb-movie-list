# 0003 — Lume

Implementada em 16/12/2026. A página deixava a coleção escondida atrás de uma busca e dedicava metade da abertura à marca. O objetivo é permitir descobrir e salvar títulos desde a primeira tela.

- R1. Monograma K1 pequeno preservando as dobras, nome Lume, paleta grafite e lima, tipografia Bricolage Grotesque e DM Sans.
- R2. Cinco destaques panorâmicos e fileiras editoriais com navegação acessível por teclado e toque. O início deve abrir sem chamadas de catálogo à OMDb.
- R3. Busca expansível, filtros, paginação, detalhes, coleção com contadores e transferência em JSON. Preservar os contratos de URL, dados locais e API.
- R4. Validar em 320, 390, 768, 1440 e 1920 px. Entregar pela main no mesmo domínio.

A curadoria será estática. Consultas e detalhes usam a integração externa existente, com segredo no servidor. AB-01. Texto importado deve ser exibido como texto, inclusive ao conter marcação. AB-02. Uma consulta antiga não deve substituir a nova. Nenhuma nova conta ou coleta de dados. Limitar o carregamento inicial à primeira imagem de destaque e aos pôsteres próximos da tela.
