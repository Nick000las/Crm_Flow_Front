# API, cache, tempo real e monitoramento

## Regras

O lint cobre: `.api.js` sem React, componente, página ou hook.

- Chame a API só pelo `authApi` de `useAuth()` (empresa) ou `useAdminAuth()` (MASTER); nunca `fetch` com token.
- Escreva uma função fina por rota em `api/*.api.js`, recebendo `authApi` primeiro.
- Junte as chaves do React Query em `query-keys.js` do módulo e invalide só o que a gravação afeta.
- Decida pelo `error.code`, nunca pelo texto da mensagem.
- Mande a versão que a rota pede (`expectedUpdatedAt`, `versao` ou `versaoAtual`); no 409, ofereça recarregar sem apagar o rascunho.
- Atualização otimista volta ao valor anterior se o back recusar.
- Mostre o número que o back calculou; não refaça total, percentual ou nota.
- `null` não é zero: sem valor ou sem permissão, não mostre `R$ 0`.
- Dinheiro trafega em centavos inteiros, e data vem com o fuso da empresa, não do navegador.

Tempo real:

- Um socket por tela, pelos hooks que já existem; o evento só traz ids e serve para reler a API.
- Releia tudo ao reconectar; não crie consulta periódica onde há socket.
- Avise só quando a conexão cair, nunca "Conectado".

Privacidade:

- Token, dado de pessoa e resposta da API nunca vão para `localStorage` nem para o cache do service worker.
- Relate erro só com `relatarErro` (`src/lib/monitoramento.js`); campo novo passa por `src/lib/monitoramento-limpeza.js`, com teste.
- Não escreva dado de pessoa no console.

## Exemplar

- API, hook, chaves e regra pura: `src/modules/crm/api/orcamentos.api.js`, `src/modules/crm/hooks/use-orcamentos.js`, `src/modules/crm/query-keys.js` e `src/modules/crm/lib/orcamento.js`
- Tempo real: `src/modules/atendimento/inbox/hooks/use-inbox-tempo-real.js` e `src/modules/atendimento/inbox/lib/tempo-real.js`

## Armadilhas

- O back manda `userId`; a sessão converte para `user.id`. Teste com `userId`, sem `id`.
- `authApi.upload` monta o envio do `FormData`: não defina `Content-Type`.
- Renovar o token fora de `authApi.refreshAccessToken` derruba a sessão quando duas renovações correm juntas.
- `VITE_API_URL` pode ser um caminho (`/api`): monte o endereço do socket com `enderecoDoSocket`.

## Validar

- Teste a regra pura em `lib/`; na tela, teste erro, conflito e reconexão.
