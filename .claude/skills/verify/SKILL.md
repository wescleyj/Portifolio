---
name: verify
description: QA do wescley.dev local, com o objetivo de quebrar o site. Use depois de mudar código ou quando pedirem /verify ou /verify tudo.
---

# Verify

**O objetivo é quebrar o app.** "Funcionou no caminho feliz" não encerra o teste.
Só ataca o app local com dados de teste. Nunca wescley.dev nem serviços de terceiros.
Encontra e relata; só corrige se o usuário pedir.

- `/verify`: o que mudou e o que depende disso.
- `/verify tudo`: todas as páginas, o Studio e a API.

## 1. Subir

    C=.claude/skills/verify/compose.yml
    docker compose -f $C down -v && docker compose -f $C up -d --build
    curl --retry 20 --retry-delay 1 --retry-all-errors -sf http://127.0.0.1:8080/blog > /dev/null
    node .claude/skills/verify/seed.mjs

A blog-api fica sem saída de rede. O Studio é `/_studio-wj9x4k2m`; o login do Caddy é
simulado com o cabeçalho `X-Authentik-Username: qa` (escrita exige também `X-Studio: 1`).

## 2. Caminho feliz, uma vez

Home, lista do blog, um artigo, formulário de contato e Studio.

## 3. Atacar (Playwright, desktop, celular e 320 px)

No contexto, aborte o que sair de 127.0.0.1:8080: `ctx.route(u => !u.href.startsWith(BASE), r => r.abort())`.

- Todo botão e link: clique, clique duplo, clique durante o carregamento.
- Arquivo errado ou imagem falsa solto dentro e fora da área de imagem; reordenar blocos.
- Campos vazios, só espaços, texto enorme, palavra de 200 letras, emoji, aspas, HTML.
- `?page=0|-1|abc|999`, slug inexistente, URL malformada.
- Voltar e recarregar no Studio com rascunho; duas abas salvando o mesmo artigo.
- API sem login, sem `X-Studio`, JSON inválido, tipos errados (`tags` texto, `sections: [null]`).
- Rede lenta e blog-api parada (`docker compose -f $C stop blog-api`): /blog deve abrir estático.
- Limites: contato (nome 120, e-mail e assunto 200, mensagem 5000), imagem 5 MB, 5 posts por página.

Texto cortado não aparece em `scrollWidth` (o body usa `overflow-x: clip`): compare
`getBoundingClientRect().right` de cada elemento com a largura da tela.

## 4. Conferir e relatar

A cada ataque: tela, console, `docker compose -f $C logs blog-api` e o dado gravado.
Relate por gravidade: passos, esperado, o que houve, evidência (print só do que quebrou).
Liste também o que resistiu e o que não deu para testar. Não invente falha.

## 5. Encerrar

    docker compose -f $C down -v
