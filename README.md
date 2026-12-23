# Portfólio — Wescley Júnior

**Site:** [wescley.dev](https://wescley.dev) · **Blog:** [wescley.dev/blog](https://wescley.dev/blog)

Portfólio pessoal e **Entity Home** de **Wescley Júnior Gonçalves Navarro**, estruturado com React (Vite + TypeScript + SSG) para entrega de HTML estático pré-renderizado, SEO de Entidade (`Schema.org` JSON-LD) e GEO (`robots.txt` e `llms.txt`).

## Estrutura

```text
.
├── .github/workflows/deploy.yml  # CI/CD (validação de build SSG + deploy via SSH)
├── docker-compose.yml            # Container Nginx na rede externa caddy-network
└── frontend/                     # Aplicação React + Vite + pré-renderização estática
    ├── public/
    │   ├── robots.txt
    │   ├── llms-base.txt   # a blog-api acrescenta os artigos e serve em /llms.txt
    ├── src/
    │   ├── config/seo.ts         # Metadados por rota e JSON-LD (ProfilePage/Person/BlogPosting)
    │   ├── components/
    │   ├── pages/
    │   ├── entry-server.tsx
    │   └── main.tsx
    ├── prerender.mjs
    ├── nginx.conf
    └── Dockerfile
```

> Um futuro `backend/` em Django REST Framework pode ser adicionado diretamente na raiz do repositório ao lado de `frontend/`, integrando-o ao `docker-compose.yml`.

## Desenvolvimento Local

```bash
cd frontend
npm install
npm run dev
```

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

Ao mudar o texto de qualquer página, rode `npm run lastmod` também: o teste falha enquanto a data do sitemap estiver desatualizada. A data é por idioma: mudar só o texto em inglês muda só a URL em inglês.

```bash
node --test blog-api/server.test.mjs
node --test .github/scripts/indexnow-diff.test.mjs
cd frontend && npm run build && npm test
```

## CI/CD (GitHub Actions -> VPS)

Todo `push` na branch `main` executa:
1. Job `build`: instala dependências e valida `npm run build` (client + SSR + `prerender.mjs`).
2. Job `deploy`: chama o Reusable Workflow [`wescleyj/Auto-Deploy`](https://github.com/wescleyj/Auto-Deploy) (`deploy-app.yml@main`), que conecta na VPS via SSH (porta padrão `2222`, usuário `ubuntu`), atualiza `/opt/portifolio` com `origin/main` e reconstrói os containers.
3. Job `indexnow`: espera a versão nova aparecer e envia só o que foi criado, mudou ou saiu do sitemap. Para reenviar tudo, rode o workflow manualmente com `indexnow_full`.

### Secrets necessários no GitHub (`Settings > Secrets and variables > Actions`)

| Secret | Descrição |
| :--- | :--- |
| `VPS_HOST` | IP público ou hostname da VPS |
| `VPS_SSH_KEY` | Conteúdo da chave privada SSH dedicada (ex.: `~/.ssh/github_deploy`) |
