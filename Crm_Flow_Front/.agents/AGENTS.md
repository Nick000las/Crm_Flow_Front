# Orientações para agentes — Flow CRM Frontend

Este é o ponto de entrada único para IAs neste repositório (React 19, JavaScript/JSX, Vite,
Tailwind 4, Base UI/shadcn e TanStack Query — sem TypeScript).

Antes de editar código, abra o **[Índice de Navegação](INDEX.md)** para carregar **apenas** a skill,
os design patterns e o **índice de arquivos do projeto** ([project-index/INDEX.md](references/project-index/INDEX.md))
da área que você vai alterar — evitando varrer o repositório inteiro.

## Regras inegociáveis

1. **Execute comandos na raiz do projeto** (um nível acima de `.agents/`, onde ficam `package.json`
   e `src/`).
2. **Não crie convenções paralelas**: reutilize `@/components/ui`, os tokens semânticos de
   `src/index.css`, os hooks de sessão (`useAuth`/`useAdminAuth`) e os padrões catalogados em
   [patterns/INDEX.md](patterns/INDEX.md).
3. **Não desative regras de lint** para contornar falhas. ESLint e Prettier já garantem `@file`,
   ordem de imports, bloqueio de `<form>`/`<input>`/`<select>`/`<textarea>` nativos fora de `ui/`,
   bloqueio de `window.confirm`/`alert`/`prompt` e separação de `.api.js`.
4. **Valide antes de concluir**: rode `pnpm lint:fix` nos arquivos alterados e verifique com
   `pnpm check` (ou `eslint`, `node --test` e `vite build`).
5. **Autorização real vive no backend**: esconder botões, abas ou rotas no frontend é apenas UX.
6. **`.agents/` acompanha o código**: toda mudança de comportamento, padrão, comando ou deploy
   atualiza o documento na mesma entrega.
7. **Trabalhe com o máximo de agentes em paralelo** que a tarefa permitir (Haiku, Sonnet e Opus),
   seguindo [agentes-em-paralelo.md](references/agentes-em-paralelo.md).

O pré-commit (`.githooks/`, ativado por `pnpm install`) roda ESLint e Prettier nos arquivos em stage.

## Organização e evolução de `.agents/`

Centralize instruções, skills, design patterns e referências em `.agents/`. Na raiz, mantenha apenas
o ponteiro mínimo em `CLAUDE.md` para compatibilidade com ferramentas que leem esse nome.

| Pasta                  | Papel                                                           | Limite recomendado     |
| ---------------------- | --------------------------------------------------------------- | ---------------------- |
| `INDEX.md`             | Mapa de roteamento rápido (tarefa → o que ler)                  | ≤ 120 linhas           |
| `patterns/*.md`        | Contratos reutilizáveis de UI, interação e código               | ≤ 120 linhas / arquivo |
| `skills/*/SKILL.md`    | Fluxos de trabalho sob demanda (_Progressive Disclosure_)       | ≤ 180 linhas / arquivo |
| `skills/*/references/` | Detalhes profundos de subdomínios carregados só quando preciso  | Modular por assunto    |
| `references/*.md`      | Contexto estético, arquitetura geral e integração entre módulos | Sem duplicar patterns  |

As skills e os patterns são documentos vivos: ao incorporar um padrão reutilizável ou mudar um
contrato aprovado, atualize o código de referência e o arquivo correspondente em `.agents/` na mesma
entrega (sem precisar pedir permissão extra) e informe no resumo o que foi atualizado. Nunca anexe
regras soltas no fim de `SKILL.md` fora do tema — prefira atualizar o pattern certo ou criar uma
referência dedicada.
