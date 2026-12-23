# Pattern: UI, Controles Compartilhados e Temas

## Objetivo

Manter consistência visual, semântica e de acessibilidade entre CRM, Kanban, Administração e
Configurações nos temas Claro e Escuro.

## Quando usar

Sempre que criar ou estilizar páginas, cards, botões, inputs, tabelas, badges ou ajustes de tema.

## Invariantes

- **Controles de formulário:** use sempre `Input`, `Textarea`, `Select`/`SelectSimples`,
  `NativeSelect`, `Checkbox` e `Radio` de `src/components/ui/`. Escolha o `size` (`sm` 32 px,
  `default` 36 px, `lg` 44 px) centralizado em `control-styles.js`. Buscas usam
  `Input startIcon={Search}`; uploads usam `Input type="file"`.
- **Largura de controles com ícone:** em `NativeSelect` e `Input startIcon`, o ícone (seta, lupa)
  fica num contêiner externo. Largura e `flex` vão em `wrapperClassName`; em `className` o campo
  encolhe e o ícone fica solto do lado de fora. O valor do `Select` trunca com "…" (`truncate` no
  `SelectValue`), nunca corte seco.
- **Contratos nativos preservados:** `NativeSelect` mantém `<option>`, `onChange(event)`, `name`,
  `ref` e `multiple`; `Select` (Base UI) mantém `onValueChange(value)`; `Checkbox` usa `checked` e
  `onCheckedChange(boolean)`; `Radio` preserva `onChange(event)`, `name` e setas.
- **Cards e botões:** use `Card` (`layout="plain"` quando precisar de layout próprio; `as="article"`,
  `"section"`, `"li"` ou `"fieldset"` para semântica) e `Button`. Ao renderizar `Link`/`<a>` via
  `render` no `Button` Base UI, passe `nativeButton={false}`. Ações de exclusão usam
  `variant="destructive"` desde o gatilho (ou `kb-button-danger` em trechos legados do Kanban).
  `buttonVariants()` já resolve conflitos de classe (via `cn`), então links e gatilhos de menu com
  aparência de botão herdam a mesma borda e o mesmo hover do `Button`. Ações ocasionais de uma tela
  ficam num menu "Mais"; o cabeçalho mostra só as ações diárias e a principal. Não repita no
  conteúdo links que já estão na `AppSidebar` (ex.: "Gerenciar quadros", cartões de módulos).
- **Itens de lista e cards clicáveis:** o elemento inteiro abre o destino (título com
  `after:absolute after:inset-0` sobre um contêiner `relative`; controles internos com `relative
z-10`). Ações secundárias de um item ficam num menu "⋯" (`DropdownMenu` com submenus), nunca
  numa gaveta de selects dentro do item.
- **Layout e cabeçalhos:** a raiz da tela autenticada leva `mx-auto w-full` e o máximo do
  seu tipo: `max-w-formulario` (conta, empresa no admin), `max-w-configuracoes` (lista de espera,
  cadastro da agenda), `max-w-painel` (Início) ou `max-w-tabela` (tabelas); quadro e agenda ficam
  sem máximo. No celular, filtros secundários ficam atrás de um botão "Filtros". `PageHeader` mantém `eyebrow` em `text-muted-foreground`,
  sem fundo colorido. Áreas cujo uso não é evidente usam `SectionIntro` (título + descrição visível;
  ajuda essencial nunca depende só de tooltip/hover).
- **Colunas estreitas:** conteúdo de coluna (conversa) quebra por container query (`@container`,
  `@max-lg:`), não por `sm:`; na conversa, mensagens e compositor ficam centrados em 56rem.
- **Tabelas e matrizes:** cabeçalhos seguem `TableHead`, células têm padding simétrico. Matrizes
  com `Checkbox` centralizam via contêiner `flex` (não `text-center`). Linhas clicáveis fora de
  botão/link expõem `data-interactive="true"` para exibir `cursor: pointer`.
- **Tokens e tema:** use tokens semânticos de `src/index.css` (`background`, `surface`,
  `surface-elevated`, `border`, `border-strong`, `primary`, `destructive`, `success`, `warning`,
  `info`). Ajustes exclusivos do modo claro ficam em `src/styles/light-theme.css` sob
  `:root:not(.dark)` usando `theme-page-header`, `theme-card`, `theme-data-toolbar`,
  `theme-data-table`. Apenas `flow-crm:theme` vai para `localStorage`.
- **Tipografia e idioma:** rótulos em português com `Geist Variable` (`font-sans`) e `tabular-nums`
  em números/moedas/datas. Use `font-mono` **apenas** para códigos técnicos (OTP, `requestId`,
  chaves de API, subdomínios de confirmação). Abaixo de `text-xs`, use `text-2xs` (11 px, o
  piso), nunca `text-[Npx]`; `text-3xs` é legado. Caixa alta tem dois papéis, com classe própria em
  `src/index.css`: `eyebrow` (rótulo de seção: "ETIQUETAS", grupos de menu) e `meta-label` (rótulo
  de dado: "VALOR", legendas, `TableHead`, sobretítulo do `PageHeader`); selos ficam no `Badge`.
  Títulos de seção (`h2`/`h3`) são `font-semibold`; ícones usam classe (`size-4`), não `size={n}`.
- **Acessibilidade (WCAG 2.2 AA, verificada com axe-core):** o nome acessível contém o texto
  visível, começando por ele (`aria-label` só em botão de ícone ou com o texto oculto; detalhe extra
  vai em `sr-only` no fim). Informação dita só por cor ou `title` também vai em `sr-only`.
  `aria-label` nunca em `div`/`span` sem papel. Alvos clicáveis têm ≥ 24 px (o visual pode ser
  menor dentro). Texto colorido sobre fundo tingido mistura a cor com `--foreground` para passar de
  4,5:1 nos dois temas. Gráficos com resumo em `role="img"` usam `accessibilityLayer={false}`.
- **Painéis internos:** bloco destacado dentro de card ou diálogo usa `surface-subtle`; não refaça
  `rounded-xl border bg-surface/NN` à mão.

## Cabeçalho, barra de filtros e erros de tela

- `PageHeader` não tem linha divisória; as ações descem se não sobram 20rem para o título.
  Subpáginas usam `trail` (`PageTrail`: "Pai › Atual") como sobretítulo, sem botão "Voltar".
- Barras de lista seguem o formato do Kanban: busca `h-8`, atalhos de 1 clique em chips
  `rounded-full` com `aria-pressed`, filtro completo em botão `outline sm`; à direita, contagem e
  ações secundárias (`ghost xs`: Visões, Colunas, Filtros salvos).
- Ações destrutivas de um registro aberto (Excluir) ficam no menu "⋯", com confirmação. No CRM,
  também nas linhas e cartões (`modules/crm/components/menu-excluir.jsx`; travado, o menu diz o
  motivo).
- Menu em gaveta, altura baixa e `alvo-de-toque`: [pwa-and-mobile](../skills/pwa-and-mobile/SKILL.md).
- Abas que não cabem quebram de linha (`flex-wrap`), não rolam cortadas.
- No celular, tabela de configuração vira um cartão por linha, com rótulo na célula
  (`lib/tabela-em-cartoes.js` do CRM; matriz larga decide pelo contêiner). Leads: cartões até `lg`.
- A raiz do `AppShell` é `relative` + `overflow-hidden`: elementos `absolute` sem ancestral
  posicionado (ex.: textos `sr-only` em colunas fora da tela) ficam recortados e não alargam a
  página. Não remova o `relative`.
- O `AppShell` envolve cada tela em `ScreenErrorBoundary` (`src/components/screen-error-boundary.jsx`):
  um erro de renderização mostra "Esta tela não carregou" sem derrubar o menu; trocar de rota limpa.

## Formulários de tela e listas no celular

- Rodapé de salvar em telas de configuração: `BarraSalvarConfig` ("Descartar" → "Salvar", à direita,
  desabilitados sem mudança), também fora do CRM (ex.: expediente e regras da agenda).
- Tabela de gestão vira cartões abaixo de `md` (`block md:table`, como em `uso-ia-table.jsx`).
- Na agenda o produto fala "Quem atende" (filtro, detalhe) e "Equipe e salas" (cadastro), não
  "Recurso".

## Referência real no código

- `src/index.css` e `src/styles/light-theme.css`
- `src/components/ui/control-styles.js`, `src/components/ui/components.test.js`
- `src/components/page-header.jsx`, `src/components/section-intro.jsx`, `src/components/empty-state.jsx`

## Anti-padrões

- Recriar borda/fundo/raio de card ou input por módulo, ou sobrescrever controles por seletor genérico.
- Usar `rounded-none` em controles/modais ou `font-mono` para valores monetários e datas.
- Transformar cores de etiqueta/status em novas variantes de botão.

## Texto que pode não caber

Texto variável com `truncate`/`line-clamp-*` usa `TextoCortado` (`@/components/texto-cortado`): a
dica só aparece quando há corte de verdade (mouse ou foco); no toque o texto quebra a linha
(`quebrarNoToque={false}` em caixas de altura fixa). Em títulos e valores, prefira quebrar a linha.
O pai em `grid`/`flex` precisa de `min-w-0`, senão a linha cresce e nada é cortado.

Texto digitado ou vindo de fora (mensagem, URL, nome de arquivo, erro) usa `wrap-anywhere`, não
`break-words`: só o primeiro reduz a largura mínima em `grid`/`flex`. Pode ir no contêiner (é
herdado); `Textarea` com `field-sizing-content` precisa da classe nele mesmo. Campos lado a lado
com erro inline usam `content-start` em cada célula, para o erro não empurrar os vizinhos.
