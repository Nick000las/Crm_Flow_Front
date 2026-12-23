# Índice do Projeto — Regras do tenant (M8.1)

> Gerado automaticamente por `pnpm index:update` (7 arquivos).
> Regras configuráveis da empresa com rascunho, prévia, ativação, versões e restauração, sem rota própria (usadas pelas comissões do financeiro, M7.4, e pelo ciclo das assinaturas, M9.2): páginas, APIs, hooks e regras puras em `src/modules/regras/`.

## Transporte HTTP (`api/`)

- `src/modules/regras/api/regras.api.js` — `listarRegras, criarRegra, salvarRascunho, obterPrevia, ativarRegra, listarVersoes +2` · Rotas das regras do tenant (M8.1), só DONO: regras com rascunho, prévia, ativação, versões e restauração.

## Componentes (`components/`)

- `src/modules/regras/components/dados-da-regra-ativa.jsx` — `DadosDaRegraAtiva` · Lê os dados da versão que está valendo: a lista de regras não os traz ('rascunho: null').
- `src/modules/regras/components/linha-da-regra.jsx` — `LinhaDaRegra` · Uma regra na lista do módulo dono do tipo (M8.1): estado, o que está valendo, o rascunho e as ações do c…
- `src/modules/regras/components/previa-dialog.jsx` — `PreviaDialog` · Prévia e ativação do rascunho (M8.1): o texto em português e o exemplo numérico com valores fictícios. E…
- `src/modules/regras/components/versoes-dialog.jsx` — `VersoesDialog` · Histórico de versões da regra, da mais nova para a mais antiga, com "Restaurar" (M8.1). Tipo comum: a ve…

## Hooks (`hooks/`)

- `src/modules/regras/hooks/use-regras.js` — `regrasKeys, useRegras, usePrevia, useVersoes, useMutacaoDeRegra` · Queries e mutações das regras do tenant (M8.1). Ativar, restaurar e arquivar mexem na lista e nas versõe…

## Regras puras (`lib/`)

- `src/modules/regras/lib/regras.js` — `ESTADOS, estadoDaRegra, previaDesatualizada, exigeConfirmacao, nomeDuplicado, semRascunho +1` · Regras do tenant (Negócio M8.1): o estado de cada regra na lista e os erros do ciclo rascunho → prévia →…

Voltar ao [Índice de Arquivos](INDEX.md) ou ao [Índice Geral](../../INDEX.md).
