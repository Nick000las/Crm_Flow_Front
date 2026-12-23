# Testes e console

## Regras

- Use só `node:test`, `node:assert/strict` e Playwright: não existe Jest, Vitest nem Testing Library aqui.
- Toda regra pura de `lib/` tem `*.test.js` ao lado.
- Teste comportamento e contrato, nunca parágrafo de documentação.
- Fluxo novo de tela tem teste em `e2e/`, com a API simulada pelos ajudantes de `e2e/helpers/`.
- Mudou login, conversa, negócio, agendamento ou isolamento entre empresas: rode também o teste com o back real.
- Console limpo: nenhuma tela deixa erro ou aviso, no `pnpm dev` ou no build. Corrija a causa, não silencie.
- Use só dado fictício (`@example.test`).

| Mudou                   | Comando                                       |
| ----------------------- | --------------------------------------------- |
| Uma regra               | `node --test src/lib/tours.test.js`           |
| Qualquer código         | `pnpm lint && pnpm test`                      |
| Rota, import ou CSS     | `pnpm build`                                  |
| Uma tela                | `pnpm test:e2e <arquivo>`                     |
| Fluxo que cruza o back  | `pnpm test:e2e:real <arquivo>` (exige Docker) |
| Velocidade da navegação | `pnpm medir:navegacao`                        |

## Exemplar

- Regra pura: `src/lib/tours.test.js`
- Componente no DOM: `src/components/ui/components.test.js`
- Sessão: `src/hooks/create-auth-session.test.js`
- Tela: `e2e/funil-fluxo-completo.spec.js`
- Back real: [docs/e2e-real.md](../../docs/e2e-real.md)

## Armadilhas

- Teste com JSX ou `@/` carrega o módulo pelo `createServer` do Vite; o Node não compila JSX.
- Restaure os globais, feche o servidor e limpe os timers no `after`, senão o `node --test` não termina.
- Recharts recebe `height` em número; com `100%` ele avisa no console.
- `StatusToast` e `ApiErrorAlert` dentro de `<p>` geram HTML inválido e aviso no console.
- Medir contraste no meio de uma animação dá resultado falso.

## Validar

- O pré-commit confere lint e Prettier do que está em stage; o CI roda `pnpm check`, `test:e2e` e `test:e2e:real`.
