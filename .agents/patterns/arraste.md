# Arraste

## Regras

- Prenda a prévia e o ponto de soltura ao contêiner com `src/lib/drag-bounds.js`.
- Lista ordenável anda só na vertical; quadro cruza colunas dentro de `[data-drag-boundary]`; editor de formulário cruza seções.
- Com `@dnd-kit`, use `dragBoundsModifier`, `useLinhaOrdenavel` e `canScrollDragArea`.
- No Kanban (arraste nativo), use `useBoundedNativeDrag`.
- Mova na tela na hora e volte ao lugar se o back recusar.
- Dê alternativa por teclado ou botão ("Mover para…", ↑ e ↓).

## Exemplar

- Lista: `src/modules/crm/components/config-distribuicao/form-distribuicao.jsx`
- Quadro: `src/modules/crm/pages/quadro-page.jsx`
- Nativo: `src/hooks/use-bounded-native-drag.js`

## Armadilhas

- Limitar só a soltura deixa a prévia vazar pela tela.
- Cartão não anima entrada durante o arraste: veja [animações](animacoes.md).

## Validar

- Arraste até as bordas, solte fora, cancele com Esc e repita pelo teclado.
