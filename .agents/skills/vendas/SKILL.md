---
name: vendas
description: Negócios no frontend do CRM (quadro e lista, painel do negócio, funis e editor, oportunidades, previsão, assertividade, orçamentos e catálogo). Usar em negocio*, quadro, funil-editor, config-pipelines, oportunidades, forecast e orçamentos de src/modules/crm/.
---

# CRM: negócios, funis, previsão e orçamentos

## Regras

Rotas e cache: valem as de [crm](../crm/SKILL.md).

Negócios (`/crm/negocios`):

- Quadro e lista são duas visões da mesma página, e visão, funil, busca e filtros ficam na URL.
- Mantenha os redirecionamentos de `/kanban/pipeline`, `/crm/funil` e `/crm/oportunidades/:id`: notificações e o back usam esses links.
- Ganho e Perdido não são colunas: são faixas no rodapé e um filtro.
- Todo arraste tem "Mover para…" e respeita `card.podeMover`.
- Se faltar campo (`CAMPOS_OBRIGATORIOS`), peça-o e grave o status por último.
- Mover para outro funil espera o back responder; 409 é versão antiga.
- Lead com negócio vazio no funil: preencha esse, não crie outro.

Funis:

- Uma pessoa tem vários negócios; os campos comerciais do lead vêm do principal, que o back escolhe.
- Resolva o rótulo do status pelo funil (`pipelineId`): a chave se repete entre funis.
- Entrada fica fixa no início; Ganho (100%) e Perdido (0%), no fim, uma de cada, sem arrastar nem desativar.
- O editor grava etapas a cada ação, sem rascunho; dias e probabilidade só mudam no painel da etapa.
- Envie só o que mudou; nunca `staleDays` sem alteração.
- Reordenar manda todos os ids; etapa nova entra e depois é ordenada.
- Desativar etapa com negócios exige movê-los antes; a resposta 200 pode trazer `falhas`.
- O limite de funis vem da API.

Previsão:

- Mês atual e fuso vêm da resposta, não do navegador.
- Sem dados, mostre vazio, nunca gráfico zerado.
- Assertividade é de DONO e MASTER: 403 esconde a aba.

Orçamentos:

- A prévia (`calcularPrevia`) é só visual; o valor salvo é o do back.
- Desconto acima do teto: só o DONO força, com confirmação.
- Baixe o PDF por `authApi`, nunca com token na URL.

## Exemplar

- Estado na URL: `src/modules/crm/lib/negocios-url.js` e `src/modules/crm/pages/negocios-page.jsx`
- API, hook e regra: `src/modules/crm/api/orcamentos.api.js`, `src/modules/crm/hooks/use-orcamentos.js` e `src/modules/crm/lib/orcamento.js`
- Teste de navegador: `e2e/funil-fluxo-completo.spec.js`

## Armadilhas

- Mudar o status zera a probabilidade própria: mande as duas na mesma chamada.
- Dois funis de destino ativos para a mesma origem criariam dois cards: bloqueie. Por isso funil duplicado nasce com a automação desligada.
- Criar por modelo manda só `{ nome, modeloId }`; `tipo` junto dá 400.
- "Descartar" na Entrada arquiva; não marca como perdido.
- "Novo negócio" exige o módulo Kanban e as duas flags de quadro: `crm.quadro_comercial` e `kanban_universal.quadros_entidade`.
- A próxima tarefa é da pessoa, não do negócio.
- O socket do quadro vem do `Outlet` do `KanbanLayout`; o CRM não importa o Kanban.

## Validar

- `node --test "src/modules/crm/**/*.test.js"` e `pnpm test:e2e funil negocios`.
- Mover por arraste e por teclado, com recusa do back e com duas abas abertas.
