---
name: frontend
description: Camadas, responsabilidades e estilo de código do frontend. Usar ao criar ou alterar qualquer tela, componente, hook, API ou regra em src/; combine com a skill da área (crm, vendas, kanban, atendimento, agenda, plataforma).
---

# Frontend: camadas e código

## Regras

O lint cobre: `@file`, ordem de imports, controles nativos fora de `ui/`, `window.confirm` e parecidos, e `.api.js` sem interface.

Camadas de `src/modules/<modulo>/`:

- `pages/` compõe a tela; `components/` desenha um assunto e avisa por eventos.
- `hooks/` guarda consulta, gravação e estado de um fluxo.
- `api/` tem uma função fina por rota.
- `lib/` tem regra pura, com teste ao lado; conta e decisão não ficam no JSX.
- Vire compartilhado (`src/components`, `src/hooks`, `src/lib`) só o que dois módulos usam.

Código:

- Olhe um arquivo vizinho antes de criar componente, helper ou pasta.
- Descreva no `@file` o que o arquivo entrega; achou um genérico no arquivo que mexeu, melhore.
- Não fixe na tela rótulo, opção, limite ou permissão que a API manda.
- Mude só o que a tarefa pede: não reformate nem renomeie arquivo alheio.

Leia conforme a mudança:

- Campo ou envio: [formulários](../../patterns/formularios.md). Janela ou exclusão: [janelas](../../patterns/dialogos.md).
- Consulta: [dados](../../patterns/dados.md) e [carregamento](../../patterns/carregamento.md).
- Visual: [aparência](../../patterns/ui.md), [textos](../../patterns/textos.md), [responsividade](../../patterns/responsividade.md) e [animações](../../patterns/animacoes.md).

## Exemplar

Recurso completo a copiar (respostas rápidas):

- Página: `src/modules/atendimento/pages/respostas-rapidas-page.jsx`
- Diálogo com formulário: `src/modules/atendimento/components/resposta-rapida-dialog.jsx`
- Hook: `src/modules/atendimento/inbox/hooks/use-respostas-rapidas.js`
- API e teste: `src/modules/atendimento/inbox/api/respostas-rapidas.api.js` e `src/modules/atendimento/inbox/api/respostas-rapidas.api.test.js`
- Regra pura: `src/modules/atendimento/inbox/lib/respostas-rapidas.js`

Lista com filtros na URL: `src/modules/crm/pages/leads-page.jsx`.

## Armadilhas

- `pnpm lint:fix` reescreve o repositório inteiro, inclusive o que outra pessoa está editando. Use `pnpm exec eslint --fix <arquivos>` e `pnpm exec prettier --write <arquivos>`.
- Arquivo de `lib/` testado direto pelo Node importa por caminho relativo com `.js`, sem `@/`.
- Estilo e formatação completos: [PADRAO_DE_CODIGO.md](../../../PADRAO_DE_CODIGO.md).

## Validar

- Testes dos arquivos alterados e a validação padrão do [AGENTS.md](../../AGENTS.md).
- Abra a tela: carregando, vazia, com erro, com texto longo, com teclado e com o console aberto.
- Relate o que mudou, o que passou e o que não foi executado.
