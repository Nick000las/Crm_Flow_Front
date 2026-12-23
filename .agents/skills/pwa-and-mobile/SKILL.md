---
name: pwa-and-mobile
description: Implementar, revisar e testar PWA, service worker, comportamento offline, layout responsivo mobile e suíte E2E Playwright (320px a 1440px) no frontend Flow CRM. Use ao mexer em public/, src/pwa/, build/pwa-plugin.js, e2e/ ou responsividade/toque.
---

# PWA, Mobile e Testes E2E — Frontend Flow CRM

Use esta skill ao trabalhar em `public/`, `build/pwa-plugin.js`, `src/pwa/`, `e2e/`,
`playwright.config.js` ou ajustes de responsividade e toque. Consulte também
[docs/pwa.md](../../../docs/pwa.md).

## Mapa de arquivos (`project-index`)

- **PWA, estilos e utilitários:** [core-and-shared.md](../../references/project-index/core-and-shared.md)
- **Shell em gaveta (sem `menu-fixo:`):** [shell-auth-admin.md](../../references/project-index/shell-auth-admin.md)
- **Suíte E2E:** `e2e/pwa.spec.js` e `playwright.config.js`

## Service Worker e segurança de cache

- Manifesto e ícones (regulares e maskable) ficam em `public/`. `build/pwa-plugin.js` gera o
  service worker versionado; `src/pwa/` controla instalação, conectividade e atualização.
- **Regra rígida de cache:** cacheie **apenas arquivos estáticos públicos**. Sessões, tokens,
  respostas da API, anexos, URLs autenticadas e dados de pessoas **nunca** entram no cache do
  service worker.
- **Atualizações seguras:** novas versões aguardam aprovação explícita do usuário antes de
  recarregar a página, preservando rascunhos em andamento (inclusive quando outra aba ativou a
  atualização).

## Interfaces móveis e toque

- **Navegação em tela estreita (abaixo de 1024 px) ou baixa (até 500 px):** o menu em gaveta no `AppShell` reúne módulos e páginas no mesmo `Sheet`
  (inclusive quando não há módulo ativo), preservando `modulosVisiveis`, sessões separadas,
  notificações (`SinoNotificacoes`) e botão de tutorial no cabeçalho.
- **Viewport e áreas seguras:** use `h-dvh`/`min-h-dvh` e `.app-safe-area` (`env(safe-area-inset-*)`).
- **Ergonomia de toque (`@media (pointer: coarse)`):** campos com `16 px` (evita zoom automático no
  iOS) e alvos clicáveis com mínimo de `44 px`.
- **Overflow controlado:** rolagem horizontal fica restrita a tabelas e quadros, **nunca** na página
  inteira. Ações principais continuam visíveis em 320 px; modais respeitam a altura disponível e
  rotação de tela com rolagem interna própria.

## Menu, altura baixa e toque

- **Menu lateral:** fixo só com 64rem de largura e mais de 500 px de altura (variante `menu-fixo:`
  de `src/index.css`, espelhada em `src/lib/menu-fixo.js`); fora disso é gaveta. Mude os dois juntos.
- **Altura baixa** (celular deitado, teclado aberto, zoom): use a variante arbitrária
  `[@media(max-height:500px)]:`. Até 700 px (`[@media(max-height:700px)]:`) o menu se compacta.
- **Toque:** `Button` e `buttonVariants()` trazem a classe `alvo-de-toque` (44 px com
  `pointer: coarse`). Em `<button>` próprio, some essa classe; para não mudar o desenho, amplie com
  `pointer-coarse:after:*`. O `Switch` (`ui/switch.jsx`) já amplia a área de toque pelo seletor
  `[data-slot='switch']::after` em `src/index.css`; a lista da agenda usa `alvo-de-toque` no botão "Livre". Dicas de teclado somem com `pointer-coarse:hidden`.

## Validação e armadilhas conhecidas

- `pnpm test` cobre contratos unitários do PWA (`src/pwa/*.test.js`).
- `pnpm test:e2e` valida o build em Chromium com API simulada nas larguras **320, 393, 768, 1024 e
  1440 px**, cobrindo toque, modo offline e isolamento de cache.
- **Armadilhas conhecidas:** nunca interceptar ou cachear rotas da API, `/auth/*`, `/f/:token` ou
  requisições de escrita; nunca duplicar `data-tour` desktop dentro do `Sheet` mobile.
