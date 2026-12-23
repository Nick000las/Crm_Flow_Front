---
name: pwa
description: Aplicativo instalável, service worker, cache, modo sem conexão e publicação do frontend. Usar ao mexer em public/, src/pwa/, build/pwa-plugin.js, Dockerfile ou deploy/.
---

# PWA e publicação

## Regras

- Guarde no cache só arquivo estático público; nunca API, sessão, anexo, link com token ou dado de pessoa.
- Versão nova espera a pessoa aceitar antes de recarregar, para não perder rascunho.
- Não intercepte rota da API, `/auth`, `/f/` nem gravação.
- Mudou a publicação: atualize [docs/pwa.md](../../../docs/pwa.md).

## Exemplar

- Geração: `build/pwa-plugin.js`; instalação e atualização: `src/pwa/pwa-store.js`

## Armadilhas

- `sw.js` e `index.html` são servidos com `no-cache`; só `assets/` tem cache longo.
- Tela cujo arquivo sumiu na publicação nova recarrega sozinha uma vez.
- O proxy precisa passar o WebSocket de `/api/socket.io`.

## Validar

- `node --test src/pwa/*.test.js` e `pnpm test:e2e pwa`.
- Layout e toque: [responsividade](../../patterns/responsividade.md).
