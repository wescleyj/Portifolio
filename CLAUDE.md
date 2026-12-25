# Portfólio wescley.dev

Idioma do projeto: português do Brasil.

## Comandos

    cd frontend && npm ci && npm run dev
    cd frontend && npx tsc --noEmit -p . && npm run build && npm test
    node --test blog-api/*.test.mjs .github/scripts/indexnow-diff.test.mjs

Site completo local e testes de quebra: skill `/verify`.

## Convenções
- Merge na `main` faz deploy. Mude por pull request.
- Mudou o texto de uma página: `cd frontend && npm run lastmod` e commit do `content-dates.json`.
- `portifolio` (grafia antiga) segue em Docker, deploy e VPS: não renomear sem planejar.
- Página nova segue a skill de SEO e GEO.
- Não criar nem propor artigos novos sem o dono pedir.

## Docs
- `docs/PRODUCT.md`: antes de decidir o que entra no site.
- `docs/DESIGN.md`: antes de mexer em visual ou arquitetura.
- `docs/SECURITY.md`: antes de mexer em API, login, formulário ou upload.
