# Equipe da empresa, convite e papel trocado (U1)

Contrato: handoff do U1 (handoff-front-u1), nos documentos de negócio do repositório do back.

- **Tela:** `/configuracoes/equipe` (`src/modules/equipe/`), só DONO, com cartão em Minha conta. As ações por
  situação saem de `acoesDaPessoa` (`lib/equipe.js`); a sessão de suporte só lê.
- **Convidar:** 200 mesmo com recusas: `descreverResultado` por e-mail. No reenvio, o 429 com `Retry-After` trava só
  aquele botão; sem o cabeçalho é o limite do dia, sem contagem.
- **`/convite`:** árvore pública (`pagina-publica-app.jsx`). O token sai da barra ao abrir e vai só no corpo. Ao
  aceitar, `location.replace('/')`: o app abre pelo cookie, com o portão legal do login.
- **401 no meio da sessão:** todo refresh que dá certo relê `/me` (`createAuthSession`). Papel diferente dispara
  `onPapelMudou`, que descarta e relê as consultas. Refresh recusado encerra a sessão.
- **Socket:** queda por `io server disconnect` não reconecta sozinha. O Kanban e o inbox renovam a sessão e só então
  ligam de novo (`src/lib/tempo-real.js`). Socket novo precisa do mesmo.
