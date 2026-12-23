# Pattern: Tutoriais Interativos (Driver.js)

## Objetivo

Oferecer ajuda contextual passo a passo sob demanda em todas as telas principais, adaptando-se
automaticamente a permissões, feature flags, estados vazios, viewport mobile e tema ativo.

## Quando usar

Ao criar uma nova página principal, reorganizar controles centrais de uma tela existente ou ajustar
a experiência de onboarding.

## Invariantes

- **Registro centralizado:** toda definição de tour fica em `src/lib/tours.js` (`TOURS`), com passo
  introdutório (sem `element`) + passos ancorados por `data-tour="<tela>-<regiao>"`. Textos sempre
  em português claro, refletindo o comportamento real.
- **Filtragem dinâmica do DOM:** `resolveVisibleTourSteps` mantém passos introdutórios e filtra
  automaticamente seletores ausentes ou ocultos (`display: none`, `hidden`, `inert`,
  `aria-hidden="true"` ou `0` rects — como menus desktop no mobile ou botões restritos a gestores).
  Isso mantém o contador `{{current}} de {{total}}` sempre exato.
- **Ciclo de vida seguro (`useTour`):** `src/hooks/use-tour.js` resolve a rota via
  `resolveTourForRoute(pathname, search)`, esmaece ao fechar (`esmaecerCopia`), respeita `prefers-reduced-motion` (`animate` e
  `smoothScroll` desligados) e destrói a instância ao navegar ou desmontar.
- **Pontos de acesso sempre visíveis:** o usuário pode acionar o tutorial pelo botão `?` no
  `ModuleRail`, cabeçalho mobile do `AppShell`, `AccountMenu`, `CommandPalette` (`⌘K`/`Ctrl+K`),
  `ShortcutsHelpDialog` (`?`) ou cabeçalho do `AdminShell`. Ao iniciar a partir de menu/modal/sheet,
  feche a sobreposição antes de chamar `startTour()`.
- **Tema e atalhos:** estilos ficam em `src/styles/driver-theme.css` usando tokens semânticos
  (`--popover`, `--primary`, `--border`, `--font-sans`) nos dois temas. `.driver-popover` é incluído
  em `hasOpenModal()` (`src/lib/keyboard-shortcuts.js`) para suspender atalhos globais durante o
  tour.
- **Cobertura de teste:** novas rotas devem ser adicionadas em `src/lib/tours.test.js`.

## Referência real no código

- `src/lib/tours.js` e `src/lib/tours.test.js`
- `src/hooks/use-tour.js`
- `src/styles/driver-theme.css`
- `src/modules/shell/components/app-shell.jsx` e `src/modules/admin/components/admin-shell.jsx`

## Anti-padrões

- Abrir o tutorial automaticamente em toda visita (ele é sob demanda, para não interromper a operação).
- Ancorar passos em classes utilitárias Tailwind voláteis em vez de `data-tour="..."`.
- Duplicar o mesmo `data-tour` no rail/sidebar desktop e na sheet mobile simultaneamente.
