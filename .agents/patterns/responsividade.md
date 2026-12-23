# Responsividade, altura baixa e toque

## Regras

- Faça a tela funcionar de 320 a 1440 px e em monitor largo; role de lado só tabela e quadro, nunca a página.
- Mantenha a ação principal visível em 320 px; filtros secundários vão para um botão "Filtros".
- Tabela de gestão vira cartões no celular, com rótulo em cada célula.
- Abas que não cabem ficam numa linha só e rolam de lado, nunca quebram (`flex-wrap`).
- Conteúdo dentro de coluna estreita quebra por container query (`@container`), não por `sm:`.
- Use `h-dvh` e `.app-safe-area` em tela cheia.
- Trate altura até 500 px com `[@media(max-height:500px)]:`: celular deitado, teclado aberto e zoom.
- Alvo clicável tem 24 px, e 44 px no toque; `<button>` próprio leva `alvo-de-toque`.
- Esconda dica de teclado no toque com `pointer-coarse:hidden`.
- Texto variável cortado usa `TextoCortado`; em título e valor, prefira quebrar a linha.
- Texto digitado ou vindo de fora usa `wrap-anywhere`, não `break-words`.

## Exemplar

- Tabela em cartões: `src/modules/admin/components/uso-ia-table.jsx` e `src/modules/crm/lib/tabela-em-cartoes.js`
- Modal em altura baixa: `src/lib/tela-baixa.js`

## Armadilhas

- O menu é fixo só com 64rem de largura e mais de 500 px de altura: a variante `menu-fixo:` de `src/index.css` e `src/lib/menu-fixo.js` mudam juntas.
- Filho de `grid` ou `flex` precisa de `min-w-0`, senão o texto não corta e a tela alarga.
- `Textarea` com `field-sizing-content` precisa de `wrap-anywhere` nele mesmo.
- Campo com fonte menor que 16 px no toque dá zoom no iOS.

## Validar

- Olhe a tela em 320, 390, 768, 1024 e 1440 px e com o celular deitado, com texto longo.
- `pnpm test:e2e pwa`
