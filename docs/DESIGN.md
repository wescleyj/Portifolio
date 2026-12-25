# Design e arquitetura

## Visual
Preto, branco e cinza (variáveis em `frontend/src/styles/global.css`), Inter no texto e
JetBrains Mono em rótulos, cantos retos, bordas finas. Modo escuro, alto contraste e tamanho de
fonte na barra de acessibilidade.

## Arquitetura
- `frontend/`: React, Vite e TypeScript, pré-renderizado em HTML estático e servido por nginx.
- `blog-api/`: Node sem dependências. Renderiza o blog, sitemap, RSS e llms.txt, recebe o
  contato e as escritas do Studio. Dados em arquivos JSON no volume `/data`.
- Na VPS, o Caddy fica na frente e o authentik protege o Studio e `/api/studio/*`.
- As páginas saem de `frontend/src/config/routes.ts`.
- O HTML do artigo é gerado duas vezes (blog-api e React): mude os dois juntos.
