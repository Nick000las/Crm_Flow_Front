# CRMFlow — Contexto de design do frontend

Direção estética e identidade visual do produto. Para regras técnicas de componentes, formulários,
modais e animações, consulte [patterns/INDEX.md](../patterns/INDEX.md).

## Produto e stack

CRMFlow é uma plataforma B2B multi-tenant com CRM, Kanban, notificações e gestão administrativa de
tenants. O frontend atual usa **React 19, JavaScript/JSX (sem TypeScript), Vite, Tailwind 4,
Base UI/shadcn (`base-nova`) e TanStack Query**.

Rotas e navegação seguem o código atual e `src/lib/modules-registry.js`. Não use propostas antigas
de Next.js App Router, Server Components, tema dinâmico "Camaleão" ou "Trading Terminal" com fontes
monoespaçadas em valores monetários.

## Direção estética

Interface **Enterprise Minimalista Moderno** (referência Linear / Attio / Vercel): precisão
geométrica, superfícies em camadas, espaço negativo equilibrado e densidade adequada à operação
diária intensa.

- **Tipografia:** `Geist Variable` (`font-sans`) em toda a interface, com `tabular-nums` em números,
  métricas, moedas, datas e contadores. Reserve `Geist Mono Variable` (`font-mono`) apenas para
  códigos técnicos reais (OTP, `requestId`, chaves de API e subdomínios de confirmação).
- **Cor da marca:** laranja principal `--brand-orange: oklch(0.68 0.168 54)` idêntico nos modos
  claro e escuro, sempre com texto/ícones brancos (`--brand-orange-foreground`).
- **Superfícies e elevação:** bordas nítidas (`--border`, `--border-strong`) e elevações discretas
  (`--elevation-xs` a `--elevation-lg`). Evite gradientes chamativos, sombras exageradas e emojis
  coloridos como linguagem de UI.
- **Contraste e acessibilidade:** mínimo AA (4,5:1 para texto comum e 3:1 para bordas/foco) em
  desktop e mobile, nos dois temas.

## Identidade dos temas Claro e Escuro

- Claro e escuro compartilham **exatamente** estrutura, espaçamentos, tipografia, raios
  (`--radius: 0.5rem`) e navegação lateral — altere apenas cores semânticas entre temas.
- O **Rail e a Sidebar** mantêm a paleta escura fixa nos dois temas (incluindo seleção e hover).
- O painel institucional do login (`AuthShell`, tenant e admin) usa escopo `.dark` local e permanece
  escuro mesmo quando o formulário usa tema claro.
- No **modo claro** (`src/styles/light-theme.css`, escopado em `:root:not(.dark)`): páginas usam
  fundo branco, cards e campos brancos, texto azul-marinho (`#192b45`) e o mesmo laranja nas ações.
  CRM usa acento azul e Kanban usa acento violeta nos ícones de módulo; status usam verde, azul,
  âmbar e vermelho conforme significado semântico.
- **Modo escuro** (`.dark` em `src/index.css`) é referência aprovada: preserve seus tokens OKLCH ao
  ajustar o tema claro.

## Fora de escopo nesta etapa

- Tema dinâmico "Camaleão" por tenant (manter apenas `light` / `dark` / `system` locais).
- Uploads em formulários públicos (FM7) e gestão de usuários do tenant pela interface.
- TOTP como segundo fator (apenas MFA por e-mail).
