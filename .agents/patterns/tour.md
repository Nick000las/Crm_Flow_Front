# Tutorial da tela (Driver.js)

## Regras

- Registre todo tutorial em `src/lib/tours.js`: um passo de abertura e passos presos a `data-tour="<tela>-<regiao>"`.
- Tela principal nova entra em `TOURS`, em `resolveTourForRoute` e em `src/lib/tours.test.js`.
- Descreva o que a tela faz hoje; mudou o controle, mude o passo.
- O tutorial só abre a pedido; nunca sozinho.
- Feche menu ou janela antes de chamar `startTour()`.
- Estilo fica em `src/styles/driver-theme.css`, com tokens.

## Exemplar

- `src/lib/tours.js` e `src/hooks/use-tour.js`

## Armadilhas

- Passo de elemento ausente ou escondido some sozinho: não crie variante por papel ou tamanho.
- Não repita o mesmo `data-tour` no menu fixo e na gaveta.
- Não prenda passo em classe do Tailwind.

## Validar

- `node --test src/lib/tours.test.js tooling/data-tour.test.js`: todo seletor existe no JSX.
