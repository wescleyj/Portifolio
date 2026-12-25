# Portfólio — Wescley Júnior

**Site:** [wescley.dev](https://wescley.dev) · **Blog:** [wescley.dev/blog](https://wescley.dev/blog)

Portfólio pessoal e **Entity Home** de **Wescley Júnior Gonçalves Navarro**, estruturado com React (Vite + TypeScript + SSG) para entrega de HTML estático pré-renderizado, SEO de Entidade (`Schema.org` JSON-LD) e GEO (`robots.txt` e `llms.txt`).

## Como funciona

```text
visitante → Cloudflare → Caddy (VPS) → nginx (portfolio) → blog-api → /data
                           └─ authentik: só o Studio e /api/studio/*
```

- **Páginas fixas** (início, sobre, projetos, contato): pré-renderizadas em HTML no build e servidas pelo nginx.
- **Blog:** os artigos são criados depois do build, então a blog-api monta o HTML, o sitemap, o RSS e o `llms.txt` na hora do pedido.
- **Escrita:** o Studio e a API de artigos ficam atrás do login do authentik.

O porquê de cada escolha está em [docs/DESIGN.md](docs/DESIGN.md), e as defesas e correções de segurança em [docs/SECURITY.md](docs/SECURITY.md). Para relatar uma falha, veja o [SECURITY.md](SECURITY.md).

## Estrutura

```text
.
├── frontend/              # React + Vite + TypeScript, pré-renderizado
│   ├── public/            # arquivos servidos como estão (ícones, robots.txt, llms-base.txt, verificações)
│   ├── src/config/        # rotas, idiomas, SEO e JSON-LD
│   ├── src/data/          # projetos e estudos de caso
│   ├── src/pages/         # uma por tela, incluindo o Studio
│   ├── tests/             # confere o site construído
│   ├── prerender.mjs      # gera o HTML e o routes.json
│   ├── lastmod.mjs        # datas do sitemap (content-dates.json)
│   └── nginx.conf
├── blog-api/              # Node sem dependências: blog, contato, uploads e tradução
├── docs/                  # produto, arquitetura e segurança
├── .claude/skills/verify/ # site completo local para testes de quebra
├── .github/               # testes no PR, deploy, auditoria e IndexNow
└── docker-compose.yml     # nginx + blog-api e as regras do Caddy
```

## Desenvolvimento Local

Requer Node 22.

```bash
cd frontend
npm ci
npm run dev
```

O `dev` e o `preview` sobem só o frontend: blog, contato e Studio precisam da blog-api. Para o site completo com nginx e blog-api, use a skill [`/verify`](.claude/skills/verify/SKILL.md).

Para testar o build completo com pré-renderização SSG:

```bash
cd frontend
npm run build
npm run preview
```

## Páginas de projeto, sitemap e testes

As páginas do site saem de uma fonte só (`frontend/src/config/routes.ts`). O build grava `routes.json` e a blog-api monta o `sitemap.xml` a partir dele, então página nova entra no sitemap e no IndexNow sem editar lista nenhuma.

Para criar a página de um projeto:

1. Adicione o projeto em `frontend/src/data/projects.ts` (com `slug`).
2. Crie `frontend/src/data/case-studies/<slug>.ts` com o texto em português e inglês.
3. Rode `npm run lastmod` e faça commit do `content-dates.json`.

Para ligar um projeto a um artigo (nos dois sentidos), use o campo `articles` do estudo de caso. O título do artigo é repetido ali: se mudar no Studio, atualize também.

Ao mudar o texto de qualquer página, rode `npm run lastmod` também: o teste falha enquanto a data do sitemap estiver desatualizada. A data é por idioma: mudar só o texto em inglês muda só a URL em inglês.

```bash
node --test blog-api/server.test.mjs blog-api/articles.test.mjs blog-api/storage.test.mjs
node --test .github/scripts/indexnow-diff.test.mjs
cd frontend && npx tsc --noEmit -p . && npm run build && npm test
```

## Publicar artigo por requisição

O Studio usa `/api/studio/posts/pair`, com o artigo já dividido em seções. Quem publica por requisição (o Claude, por exemplo) usa `/api/studio/articles`, que recebe Markdown e faz a conversão no servidor, com as mesmas regras do Studio. Tudo em `/api/studio/*` exige o login do authentik, e todo POST leva o header `X-Studio: 1`.

| Requisição | O que faz |
|---|---|
| `POST /api/studio/articles/preview` | Confere e mostra o resultado, sem salvar nem avisar buscadores |
| `POST /api/studio/articles` | Publica ou edita, com o mesmo corpo do preview |
| `GET /api/studio/articles/<endereço>` | Devolve o artigo nos dois idiomas, em Markdown, pronto para alterar |
| `POST /api/studio/uploads` com `Content-Type: image/png` | Sobe o próprio arquivo (`curl --data-binary @imagem.png`), sem base64 |

```json
{
  "pt": { "title": "...", "description": "...", "tags": ["Linux"], "seoTitle": "...", "seoDescription": "...", "markdown": "..." },
  "en": { "title": "...", "description": "...", "tags": ["Linux"], "seoTitle": "...", "seoDescription": "...", "markdown": "..." }
}
```

- `slug` é opcional: sem ele, o endereço sai do título. Datas, tempo de leitura e resumo são calculados.
- Para editar, envie `"editing": "<endereço>"` e só os campos que mudam. O resto, inclusive o endereço, fica como está.
- Erro responde 400 com a lista completa em `errors`, e nada é salvo. `warnings` aponta link para artigo inexistente ou do outro idioma e imagem que não está no servidor.
- `lossless: false` na leitura avisa que o Markdown não representa o artigo com exatidão: reenviar esse `markdown` mudaria o texto.

## Artigos: onde ficam e como restaurar

Os artigos ficam em `/data/posts.json`, no volume `blog-data` da VPS, fora do git. O volume é externo: numa VPS nova, crie antes com `docker volume create portfolio_blog-data`, senão o `docker compose up` falha. Se o arquivo existir e não puder ser lido, a blog-api responde 503 e recusa salvar ou apagar, para não gravar por cima.

A cada mudança, e quando a API inicia, uma cópia vai para `/data/backups` (ficam as 100 mais recentes). Para restaurar, na VPS:

```bash
cd /opt/portfolio
docker compose exec blog-api ls /data/backups
docker compose exec blog-api cp /data/posts.json /data/posts-danificado.json
docker compose exec blog-api cp /data/backups/<arquivo> /data/posts.json
```

Já o `contacts.json` (mensagens do formulário), se ficar danificado, é renomeado para `contacts.json.damaged-<data>` em vez de ser sobrescrito.

Essas cópias ficam no mesmo volume: servem para arquivo danificado e exclusão por engano. Para a perda da VPS, vale o backup da própria VPS.

## Variáveis de ambiente da blog-api

Na VPS, o `docker-compose.yml` lê estas do ambiente ou de um `.env` (fora do git). Todas têm padrão ou são opcionais.

| Variável | Para quê |
|---|---|
| `STUDIO_USERS` | Usuários do authentik que podem publicar, separados por vírgula (padrão `wescley`) |
| `STUDIO_PROXY_SECRET` | Segredo entre o Caddy e a blog-api; com ele, o cabeçalho do authentik sozinho não abre o Studio. Gere com `openssl rand -hex 32` |
| `GEMINI_API_KEY` | Tradução no Studio; sem ela, a tradução não funciona |
| `RESEND_API_KEY` | Envio do formulário de contato pelo Resend; sem ela, vai pelo FormSubmit |
| `CONTACT_FROM` | Remetente usado no Resend |

## CI/CD (GitHub Actions -> VPS)

Pull requests para a `main` passam por testes, `tsc`, build, `docker compose build` e `npm audit`. O Dependabot abre as atualizações toda semana.


Todo `push` na branch `main` executa:
1. Job `build`: roda os testes e valida `npm run build` (client + SSR + `prerender.mjs`).
2. Job `deploy`: chama o Reusable Workflow [`wescleyj/Auto-Deploy`](https://github.com/wescleyj/Auto-Deploy) (`deploy-app.yml`, fixado por commit), que conecta na VPS via SSH (porta padrão `2222`, usuário `ubuntu`), atualiza `/opt/portfolio` com `origin/main` e reconstrói os containers.
3. Job `indexnow` (o sitemap anterior é guardado antes do deploy): espera a versão nova aparecer e envia só o que foi criado, mudou ou saiu do sitemap. Para reenviar tudo, rode o workflow manualmente com `indexnow_full`.

### Secrets necessários no GitHub (`Settings > Secrets and variables > Actions`)

| Secret | Descrição |
| :--- | :--- |
| `VPS_HOST` | IP público ou hostname da VPS |
| `VPS_SSH_KEY` | Conteúdo da chave privada SSH dedicada (ex.: `~/.ssh/github_deploy`) |
| `VPS_HOST_KEY` | Chave pública do host da VPS, para o SSH não aceitar outro servidor |
