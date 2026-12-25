# Segurança (modelo de ameaça)

Para relatar uma falha, veja o [SECURITY.md](../SECURITY.md) da raiz.

## Quem usa e onde roda
Site público numa VPS, atrás da Cloudflare e do Caddy. Só o dono publica.

## O que proteger
1. Artigos (`/data/posts.json`), que não estão no git.
2. Contatos recebidos (dados pessoais em `/data/contacts.json`).
3. Acesso ao Studio e chaves (`GEMINI_API_KEY`, `RESEND_API_KEY`).

## Quem atacaria e como
Robôs de spam no contato e no `/api/tts`; visitante tentando forjar o cabeçalho do authentik
ou injetar HTML; outro site tentando escrever usando o login do dono (CSRF).

## Defesas no código
Caddy descarta `X-Authentik-*` do visitante; escritas exigem `X-Studio`; HTML escapado;
limites de tamanho e de frequência; CSP; container somente leitura e sem capabilities.

## Riscos aceitos
A confirmar com o dono. Não presumir nenhum.
