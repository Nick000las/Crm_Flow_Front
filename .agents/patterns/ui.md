# Aparência, controles e acessibilidade

## Regras

O lint cobre: `<form>`, `<input>`, `<select>` e `<textarea>` nativos fora de `ui/`.

- Use os controles de `src/components/ui/` e escolha o tamanho pela prop `size`; não refaça borda, fundo ou raio por módulo.
- Use só cor de token semântico de `src/index.css`; ajuste exclusivo do tema claro vai em `src/styles/light-theme.css`.
- Confira a tela nos temas claro e escuro; os dois têm a mesma estrutura e mudam só as cores.
- Use `Button` com `nativeButton={false}` ao renderizar link por `render`; ícone usa classe (`size-4`), não `size={n}`.
- Exclusão usa `variant="destructive"` desde o gatilho.
- Dê à raiz da tela `mx-auto w-full` e a largura do tipo: `max-w-formulario`, `max-w-configuracoes`, `max-w-painel` ou `max-w-tabela`; quadro e agenda ficam sem máximo.
- Comece a tela com `PageHeader`; subpágina usa `trail`, sem botão "Voltar".
- Mostre no cabeçalho a ação principal e as diárias; o resto vai no menu "Mais".
- Item de lista clicável abre pelo elemento inteiro (`after:absolute after:inset-0` no título); ações secundárias ficam no menu "⋯".
- Linha clicável que não é botão nem link leva `data-interactive="true"`.
- Barra de lista: busca, atalhos em chips com `aria-pressed`, filtro completo num botão, contagem à direita. No atendimento, o chip é o `ChipDeFiltro` (`src/modules/atendimento/components/chip-de-filtro.jsx`).
- Confirmação em vermelho só para o que apaga ou não tem volta; publicar, salvar e retomar usam `confirmVariant="default"`.
- Painel destacado dentro de card ou diálogo usa `surface-subtle`.
- Salvar em tela de configuração usa `BarraSalvarConfig`.
- Números, moedas e datas usam `tabular-nums`; `font-mono` só em código técnico (OTP, `requestId`, chave).
- O menor texto é `text-2xs`; caixa alta só pelas classes `eyebrow` e `meta-label`.

Acessibilidade (WCAG 2.2 AA, conferida com axe):

- O nome acessível começa pelo texto visível; `aria-label` só em botão de ícone, nunca em `div` ou `span` sem papel.
- O que é dito só por cor ou `title` também vai em `sr-only`.
- Texto colorido sobre fundo tingido mistura a cor com `--foreground` para chegar a 4,5:1.
- Gráfico com resumo em `role="img"` usa `accessibilityLayer={false}`.

## Exemplar

- Controles e tamanhos: `src/components/ui/control-styles.js`
- Cabeçalho, vazio e apresentação de área: `src/components/page-header.jsx`, `src/components/empty-state.jsx`, `src/components/section-intro.jsx`
- Horário por dia da semana (uma linha por dia): `src/components/horario-do-dia.jsx`
- Direção visual: [design](../references/design.md)

## Armadilhas

- Em `NativeSelect` e `Input startIcon`, largura e `flex` vão em `wrapperClassName`; em `className` o ícone se solta do campo.
- CSS sem `@layer` vence as classes do Tailwind: não sobrescreva controles por seletor genérico.
- A raiz do `AppShell` é `relative` com `overflow-hidden`; sem isso, textos `sr-only` alargam a página.
- Matriz com `Checkbox` centraliza por `flex`, não por `text-center`.

## Validar

- Claro, escuro, 1440 px e 390 px, com teclado; tela principal nova entra em `TELAS` de `e2e/acessibilidade.spec.js`.
