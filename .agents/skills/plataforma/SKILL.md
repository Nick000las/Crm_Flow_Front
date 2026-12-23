---
name: plataforma
description: Login, sessão, MFA, recuperação de senha, conta, menu e casca do app, notificações, páginas públicas e área MASTER (/admin). Usar em src/modules/{auth,configuracoes,shell,notificacoes,admin,dashboard}/, src/hooks, src/services e src/routes.
---

# Plataforma: sessão, casca, conta e MASTER

## Regras

Sessão:

- As sessões de empresa e MASTER são independentes: cookies próprios e `scope` em login, ativação, MFA, renovação e saída.
- O token de acesso vive só em memória; a sessão volta pelo cookie em `/auth/session`.
- Leia o usuário pelo `/me`, nunca pela resposta do login: é ele que traz módulos e flags.
- Falha de rede ao abrir não é saída: tenta de novo e mostra `SessionRecovery`.
- Entrar, restaurar ou sair limpa o cache inteiro; descarte resposta de sessão antiga.
- Tela que depende de flag chama `useRecarregarSessaoAoAbrir`.

Login:

- Mostre um desafio por vez; no 429, trave o envio com a contagem de `useBloqueioDeTentativas`.
- Após trocar a senha, entre pelo fluxo normal, com MFA; se o login falhar, diga que a senha foi salva.
- Desligar MFA pede senha; ligar não.

Páginas públicas (`/f/` e `/agendar/`):

- Ficam em árvore separada em `src/main.jsx`, sem cookie, sem sessão e sem indexação.
- Prefixo novo entra em `src/lib/pagina-publica.js`.

Casca:

- `AppShell` serve a empresa e `AdminShell`, o MASTER, que não usa o registry.
- Preferência do menu grava na hora no navegador e depois no servidor; falha não mostra erro.
- Destino de notificação novo entra em `lib/notificacoes.js` do módulo; `dados.rota` só aceita caminho interno.

MASTER:

- Contratar módulo e ligar funcionalidade são controles separados.
- Confirme suspender, cancelar e remover módulo; excluir empresa pede o subdomínio digitado.
- Mostre o percentual que o back mandou, sem recalcular.

## Exemplar

- Sessão: `src/hooks/create-auth-session.js` e o teste ao lado
- Destino de notificação: `src/modules/kanban/lib/notificacoes.js`
- Exclusão com nova tentativa: `src/modules/admin/lib/tenant-exclusao.js`

## Armadilhas

- `VerificationCode` precisa receber `sessionScope`, senão o código do MASTER vai para a sessão da empresa.
- O MASTER com empresa mantém módulos e flags dela.
- Não troque o `key` das seções da empresa ao salvar: o aviso de "salvo" some.
- Front e API precisam estar no mesmo site: `localhost` com `127.0.0.1` perde o cookie.
- O painel do login usa `.dark` local: não o ligue ao tema.

## Validar

- `node --test src/hooks/*.test.js src/services/*.test.js`.
- Teste as duas sessões no mesmo navegador: sair de uma não derruba a outra.
- Mudou o login: `pnpm test:e2e:real login`.
