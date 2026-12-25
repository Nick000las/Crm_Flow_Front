# Flow CRM Frontend: o que ler por tarefa

Inegociáveis: [CLAUDE.md](../CLAUDE.md). Leia a linha da sua tarefa e abra os outros links só quando o assunto aparecer.

| Tarefa                                           | Ler                                                                                       | Validar além do padrão         |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------ |
| Mudar tela ou componente                         | [frontend](skills/frontend/SKILL.md) + a skill da área                                    | a tela em 1440 e 390 px        |
| Tela ou seção nova                               | [tela-nova](skills/tela-nova/SKILL.md) + [frontend](skills/frontend/SKILL.md) + a da área | teste de navegador da tela     |
| CRM: pessoas, campos, configurações, formulários | [crm](skills/crm/SKILL.md)                                                                | `e2e/crm-*.spec.js`            |
| CRM: negócios, funis, previsão, orçamentos       | [vendas](skills/vendas/SKILL.md)                                                          | `e2e/funil-*.spec.js`          |
| Kanban                                           | [kanban](skills/kanban/SKILL.md)                                                          | testes de `src/modules/kanban` |
| Atendimento: conversas, bot, templates, canais   | [atendimento](skills/atendimento/SKILL.md)                                                | `e2e/atendimento-*.spec.js`    |
| Agenda e lista de espera                         | [agenda](skills/agenda/SKILL.md)                                                          | `e2e/agenda*.spec.js`          |
| Login, sessão, conta, menu, notificações, MASTER | [plataforma](skills/plataforma/SKILL.md)                                                  | `src/hooks` e `src/services`   |
| PWA, service worker, instalação                  | [pwa](skills/pwa/SKILL.md)                                                                | `pnpm test:e2e pwa`            |
| Vídeo, post ou carrossel do Instagram            | [videos](skills/videos/SKILL.md)                                                          | `node kit/conferir.mjs`        |
| Escrever ou depurar teste                        | [testes](patterns/testes.md)                                                              | o próprio teste                |
| Revisar diff ou PR                               | [revisao](skills/revisao/SKILL.md)                                                        | conforme o diff                |
| Mudar `.agents/`, lint ou `tooling/`             | [manter instruções](patterns/manter-instrucoes.md)                                        | `pnpm test:lint`               |

Por assunto:

- Tela: [aparência](patterns/ui.md) · [textos](patterns/textos.md) · [responsividade](patterns/responsividade.md) · [design](references/design.md)
- Interação: [formulários](patterns/formularios.md) · [janelas e confirmações](patterns/dialogos.md) · [carregamento](patterns/carregamento.md) · [animações](patterns/animacoes.md) · [arraste](patterns/arraste.md) · [tutorial](patterns/tour.md)
- Código: [API, cache e tempo real](patterns/dados.md) · [rotas, menu e acesso](patterns/navegacao.md) · [entre módulos e back](references/entre-modulos.md) · [agentes em paralelo](patterns/agentes-em-paralelo.md)

## Validação padrão

`pnpm lint && pnpm test`, com o limite de memória do CLAUDE.md; mudou rota, import ou CSS, também `pnpm build`. Durante o trabalho: `node --test <arquivo.test.js>`.

## Achar código

- Pastas: [mapa](references/mapa.md).
- Todo arquivo de `src/` começa com `@file`: `rg -A2 "@file" src/modules/crm/lib -g '!*.test.js'`.
- Tela de um endereço: `rg "/crm/negocios" src/routes src/lib src/modules/crm/rotas.js`.
- Onde um texto aparece: `rg "Novo negócio" src e2e`.
- Regra de produto, flag e limite: `Crm_Flow_Back/docs/produto/`. Em conflito, vale o código.
