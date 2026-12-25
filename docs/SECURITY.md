# Segurança (modelo de ameaça)

Para relatar uma falha, veja o [SECURITY.md](../SECURITY.md) da raiz.

## Quem usa e onde roda
Site público numa VPS, atrás da Cloudflare e do Caddy. Só o dono publica.

## O que proteger
Perder ou vazar os dois primeiros é o que mais dói (confirmado pelo dono).

1. Artigos (`/data/posts.json`), que não estão no git.
2. Contatos recebidos (dados pessoais em `/data/contacts.json`).
3. Acesso ao Studio e chaves (`GEMINI_API_KEY`, `RESEND_API_KEY`).

## Quem atacaria e como
Robôs de spam no contato e no `/api/tts`; visitante tentando forjar o cabeçalho do authentik
ou injetar HTML; outro site tentando escrever usando o login do dono (CSRF).

## Defesas e por que existem

**Login do Studio**
- O login é do authentik (forward auth do Caddy), não do site: não há senha nem hash no código.
- O Caddy apaga todo `X-Authentik-*` de **toda** requisição antes de autenticar. Assim, um caminho
  que escape da regra de login chega sem identidade e recebe 401. A blog-api ainda confere o
  usuário em `STUDIO_USERS`.
- O cabeçalho sozinho não basta: só nas rotas do Studio o Caddy acrescenta um segredo
  (`X-Studio-Proxy`), e a blog-api o exige. Quem alcançar o nginx ou a blog-api pelas redes Docker
  não o conhece. **Só vale com `STUDIO_PROXY_SECRET` no `.env` da VPS** (ver README); o
  `/api/studio/me` diz se está ligado, em `proxySecret`.
- O cabeçalho sozinho não basta: só nas rotas do Studio o Caddy acrescenta um segredo
  (`X-Studio-Proxy`), e a blog-api o exige. Quem alcançar o nginx ou a blog-api pelas redes Docker
  não o conhece. Vale quando `STUDIO_PROXY_SECRET` está no `.env` da VPS (ver README).
- O Caddy também reescreve o `X-Forwarded-For` enviado ao authentik, porque o visitante poderia
  forjar o primeiro IP.
- Escritas exigem `X-Studio: 1` e recusam `Sec-Fetch-Site` de outra origem: o login é um cookie,
  e outro site não consegue mandar esse cabeçalho sem um preflight, que nunca é aceito (CSRF).
- O IP usado no limite de frequência é o que o Caddy conferiu: ele sobrescreve `CF-Connecting-IP`
  e só aceita o do visitante quando a conexão vem da Cloudflare.
- A chave do Gemini fica só no servidor; o Studio não a recebe nem a guarda.
- O IP do limite de frequência é o que o Caddy conferiu: ele sobrescreve `CF-Connecting-IP` e só
  aceita o do visitante quando a conexão vem da Cloudflare.
- A chave do Gemini fica só no servidor; o Studio não a recebe nem a guarda.
- O endereço difícil de adivinhar do Studio **não** é uma defesa; ele está neste repositório.

**Entrada**
- HTML, XML e JSON-LD escapados; links de artigo só aceitam `http(s)`.
- Artigos têm o formato validado antes de salvar.
- Upload confere os primeiros bytes (PNG, JPEG, GIF ou WebP; SVG fica de fora), limita a 5 MB e
  escolhe o nome do arquivo no servidor.
- Contato tem campo-isca, limites de tamanho e 5 envios por IP a cada 10 minutos.
- `/api/tts` só fala com um destino fixo e tem limite por IP, para não virar proxy aberto.

**Execução e entrega**
- blog-api: usuário sem privilégios, sistema de arquivos somente leitura, sem capabilities e sem
  porta publicada. Os dois containers têm `no-new-privileges` e limite de memória.
- CSP, HSTS, `X-Frame-Options`, `nosniff` e `Permissions-Policy` no nginx.
- Imagens base e GitHub Actions fixadas por hash; `npm audit` e Dependabot.

## Correções que valem menção

| Problema | Efeito | Correção | PR |
|---|---|---|---|
| O Studio conferia a senha no navegador, com o hash no próprio código | Quem lesse o repositório podia tentar quebrar o hash | Login pelo authentik, conferido fora do site | commits `7d9fb3c` e `e369fd0` |
| JSON-LD sem escape (CWE-79) | Metadados do artigo podiam fechar o `<script>` | `<` escapado | [#4](https://github.com/wescleyj/portfolio/pull/4) |
| `posts.json` ilegível era lido como blog vazio | O próximo salvamento apagaria todos os artigos | 503 sem gravar, mais cópias em `/data/backups` | [#21](https://github.com/wescleyj/portfolio/pull/21) |
| Artigo novo com endereço repetido | Substituía o artigo existente | 409, nada é salvo | [#17](https://github.com/wescleyj/portfolio/pull/17) |
| Tipos errados em `tags` ou `sections` | 503 até em outro artigo, válido | 400 na entrada | [#24](https://github.com/wescleyj/portfolio/pull/24) |
| Upload aceitava qualquer conteúdo dito imagem | Arquivo arbitrário servido pelo site | Conferência dos primeiros bytes | [#24](https://github.com/wescleyj/portfolio/pull/24) |

## Riscos aceitos
Nenhum. A preferência do dono é o caminho mais seguro, mesmo que custe mais complexidade.
