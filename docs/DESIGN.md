# Design e arquitetura

## Visual
Preto, branco e cinza (variáveis em `frontend/src/styles/global.css`), Inter no texto e
JetBrains Mono em rótulos, cantos retos, bordas finas. Modo escuro, alto contraste e tamanho de
fonte na barra de acessibilidade. As fontes, o KaTeX e o highlight.js são servidos pelo próprio
site. `frontend/public/og-image.svg` é o original editável do `og-image.png`.

## Arquitetura
- `frontend/`: React, Vite e TypeScript, pré-renderizado em HTML estático e servido por nginx.
- `blog-api/`: Node sem dependências. Renderiza o blog, sitemap, RSS e llms.txt, recebe o
  contato e as escritas do Studio. Dados em arquivos JSON no volume `/data`.
- Na VPS, o Caddy fica na frente e o authentik protege o Studio e `/api/studio/*`.

## Por que assim

| Escolha | Motivo | Custo aceito |
|---|---|---|
| HTML pronto no servidor | Buscadores e robôs de IA leem o conteúdo sem executar JavaScript | Build em duas etapas (cliente e SSR) e `prerender.mjs` |
| Blog renderizado pela blog-api, não no build | Publicar um artigo não exige commit nem deploy | O HTML do artigo é gerado duas vezes (blog-api e React): mude os dois juntos |
| Página inicial passa pela blog-api | Os artigos recentes vão no HTML, sem novo deploy a cada artigo; se a API falhar, serve a do build | O bloco existe na blog-api e no React: mude os dois juntos |
| `/blog` cai na página estática se a blog-api falhar | A lista continua respondendo durante um reinício | A página estática não traz os artigos |
| Arquivos JSON em vez de banco | Um único autor e poucos artigos; o backup é copiar o volume | Não serve para várias instâncias da API |
| Gravação em arquivo temporário e renomeação | Queda no meio da escrita não deixa o arquivo pela metade | Cada salvamento reescreve tudo |
| blog-api sem dependências | Nada de terceiros para auditar ou atualizar no serviço que recebe dados | Roteamento e validação escritos à mão |
| Uma fonte de rotas (`frontend/src/config/routes.ts`) | O build grava `routes.json`, e sitemap e IndexNow saem dele | A blog-api tem uma lista reserva das cinco páginas principais |
| Datas decididas no servidor e em `content-dates.json` | `lastmod` só muda quando o conteúdo muda | `npm run lastmod` depois de mudar texto |
| Voz do artigo por `/api/tts` no nginx | O navegador não fala direto com o Google | Depende de um endereço não oficial; há reserva na voz do navegador |
| Resumo e perguntas pelo Pollinations | Sem chave nem custo no servidor | O texto e a pergunta saem do navegador para um terceiro, com aviso na tela |
| Contato salvo antes de enviar | Falha do provedor não perde a mensagem: até 20 tentativas, uma a cada 5 minutos, em mensagens de até 7 dias | Mensagens ficam em `/data/contacts.json` (as 500 últimas) |
| Containers separados e rede própria com o Caddy | A blog-api não fica na rede do proxy; o nginx é o único caminho | Uma rede Docker a mais |

`portifolio` (grafia antiga) continua em container, rede, volume e deploy: renomear mudaria o
volume onde estão os artigos, então pede um plano de migração.
