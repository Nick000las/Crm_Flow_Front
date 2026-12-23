---
name: testing-frontend
description: Escrever, executar e depurar testes unitários (node --test), testes de componentes DOM (jsdom + Vite), testes de regras de lint/integridade e suíte E2E Playwright no frontend Flow CRM. Use ao criar ou corrigir testes; nunca introduza Jest ou Vitest.
---

# Testes no Frontend Flow CRM

Este projeto **não usa Jest nem Vitest**. Toda a suíte unitária e de componentes roda no runner
nativo do Node (`node:test` + `node:assert/strict`), e a suíte E2E usa Playwright em Chromium.

## Mapa de referências de teste

- **Templates prontos:** [examples/test-templates.md](examples/test-templates.md)
- **Teste DOM canônico:** `src/components/ui/components.test.js` (`jsdom` + `vite` `createServer`)
- **Teste de sessão:** `src/hooks/create-auth-session.test.js` e `src/services/session.test.js`
- **Teste de integridade `.agents/`:** `tooling/agents-integrity.test.js`
- **Teste de regras ESLint locais:** `tooling/eslint/conventions.test.js`, `readability.test.js`,
  `format-command.test.js`
- **Suíte E2E responsiva:** `e2e/pwa.spec.js` (e `playwright.config.js`)

## Comandos práticos

| Objetivo                                        | Comando (na raiz)                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------------------- |
| Rodar 1 arquivo de teste rápido                 | `node --test src/lib/tours.test.js`                                          |
| Rodar toda a suíte unitária + integridade       | `pnpm test` (ou `node --test $(find src tooling -name "*.test.js" \| sort)`) |
| Rodar testes das regras ESLint                  | `pnpm test:lint`                                                             |
| Validar integridade de `.agents/` e `data-tour` | `node --test tooling/agents-integrity.test.js`                               |
| Rodar E2E Playwright (320–1440 px)              | `pnpm test:e2e`                                                              |
| Rodar E2E com o back real (Docker)              | `pnpm test:e2e:real` ([docs](../../../docs/e2e-real.md))                     |

- **Acessibilidade:** `e2e/acessibilidade.spec.js` passa o axe (WCAG A/AA, claro, escuro e celular);
  tela principal nova entra na lista `TELAS` dele. Violação grave ou crítica reprova.
- **Back real:** `e2e-real/` cobre os fluxos que cruzam tudo (login, conversas, negócio, agendamento,
  isolamento entre empresas); mudou um deles, rode `pnpm test:e2e:real`.
- **CI:** `../.github/workflows/quality.yml` roda `pnpm check`, `test:e2e` e `test:e2e:real`.

## Convenções obrigatórias

- **Nome e localização:** crie `*.test.js` ao lado do arquivo testado (ex.: `src/lib/tours.js` →
  `src/lib/tours.test.js`). Testes de `lib/` devem ser puros, rápidos e sem dependências de rede.
- **Imports Node:** use sempre prefixo `node:` (`node:test`, `node:assert/strict`, `node:fs`).
- **Fixtures de autenticação realistas:** o backend retorna `userId` (sem `id`). Fixtures de sessão
  precisam cobrir payloads com `userId` para testar a normalização de `createAuthSession`.
- **Regras de campo CRM:** alterações em `src/modules/crm/lib/regras.js` devem manter paridade com
  `src/modules/crm/lib/regras.casos.json`.
- **Sem testes frágeis de texto de documentação:** valide comportamento executável ou integridade
  estrutural (links, rotas, seletores, contratos), nunca comparações literais de parágrafos de docs.
- **Componentes DOM (`jsdom`):** siga `src/components/ui/components.test.js` — restaure todos os
  globais do `globalThis` no `after()`, feche o `server.close()` do Vite e desmonte o `root`.
- **Testes fora de `src/` ou em `src/`:** lembre que o ESLint também valida `*.test.js` (sem
  `@file` obrigatório em `src/**/*.test.js`, mas com `padding-line` e `simple-import-sort`).

## Armadilhas conhecidas

1. **Nunca importe `vitest`, `jest` ou `@testing-library/react`** — não existem neste repositório.
2. **Testes `jsdom` com módulos JSX** precisam do `createServer` do Vite (`ssrLoadModule`) porque o
   Node puro não compila JSX nem aliases `@/`.
3. **Limpeza de timers e globais:** sempre limpe `setTimeout`/`setInterval` e restaure
   `globalThis.window`/`document` para não travar o processo do `node --test`.
4. **Console limpo:** nenhuma tela deixa erro ou aviso no console, em `pnpm dev` ou no build. Gráfico
   do Recharts recebe `height` em número (com `100%` ele avisa altura zero ao trocar de tela), e
   `StatusToast`/`ApiErrorAlert` nunca ficam dentro de `<p>`. Corrija a causa; não silencie.
