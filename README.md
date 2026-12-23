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
    │   └── sitemap.xml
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

## CI/CD (GitHub Actions -> VPS)

Todo `push` na branch `main` executa:
1. Job `build`: instala dependências e valida `npm run build` (client + SSR + `prerender.mjs`).
2. Job `deploy`: chama o Reusable Workflow [`wescleyj/Auto-Deploy`](https://github.com/wescleyj/Auto-Deploy) (`deploy-app.yml@main`), que conecta na VPS via SSH (porta padrão `2222`, usuário `ubuntu`), atualiza `/opt/portifolio` com `origin/main` e reconstrói os containers.
3. Job `indexnow`: aguarda `https://wescley.dev/en` responder HTTP 200 e submete as rotas ao IndexNow.

### Secrets necessários no GitHub (`Settings > Secrets and variables > Actions`)

| Secret | Descrição |
| :--- | :--- |
| `VPS_HOST` | IP público ou hostname da VPS |
| `VPS_SSH_KEY` | Conteúdo da chave privada SSH dedicada (ex.: `~/.ssh/github_deploy`) |
