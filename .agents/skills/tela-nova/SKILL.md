---
name: tela-nova
description: Passo a passo para criar tela, página ou seção nova no frontend, do lugar no menu ao teste. Usar quando a tela ainda não existe; para mudar uma existente, use frontend e a skill da área.
---

# Tela nova

## Regras

Na ordem, lendo o link só na etapa dele:

1. Confirme que a tela não cabe numa que já existe.
2. Crie as pastas do módulo conforme [frontend](../frontend/SKILL.md).
3. Registre a tela em `src/lib/telas.jsx`, com esqueleto na forma dela, e a rota em `src/routes/(app)/app.routes.jsx`, com `RequireRole` se for de gestão.
4. Registre a página em `src/lib/modules-registry.js`, com papel, flag e `ativoEm`: [navegação](../../patterns/navegacao.md).
5. Monte a página com `PageHeader`, `AsyncContent`, `EmptyState`, `ApiErrorAlert` e `AcessoIndisponivel`: [carregamento](../../patterns/carregamento.md).
6. Faça formulário e exclusão por [formulários](../../patterns/formularios.md) e [janelas](../../patterns/dialogos.md).
7. Dê entrada, saída e troca com as peças de [animações](../../patterns/animacoes.md).
8. Escreva os textos por [textos](../../patterns/textos.md).
9. Registre o tutorial: [tutorial](../../patterns/tour.md).
10. Teste a regra pura, a tela em `e2e/` e a acessibilidade: [testes](../../patterns/testes.md).

Seção de configuração, no lugar dos passos 3 e 4:

- CRM: `src/modules/crm/lib/secoes-configuracoes.js`, mais `TELA_DA_SECAO` e `HUBS_CONFIGURACOES` em `src/modules/crm/pages/configuracoes-page.jsx`.
- Atendimento: `src/modules/atendimento/lib/secoes-configuracoes.js`, com `useRascunhoDaSecao` no formulário.

## Exemplar

- Página simples completa: `src/modules/atendimento/pages/respostas-rapidas-page.jsx`
- Seção com rascunho: `src/modules/crm/components/config-duplicidade/secao-duplicidade.jsx`

## Armadilhas

- Seção do CRM fora de um hub cai em "Outras".
- Página pública (sem login) fica em árvore separada: veja [plataforma](../plataforma/SKILL.md).
- Flag nova precisa também do rótulo em `src/modules/admin/lib/modulos.js` e do mesmo código no back.

## Validar

- A tela abre pelo menu, pela busca rápida e direto pela URL, e não aparece para quem não pode.
- Validação padrão, `pnpm build` e o teste de navegador da tela.
