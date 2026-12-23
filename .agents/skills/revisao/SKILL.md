---
name: revisao
description: Roteiro de revisão do frontend antes do merge (sessão, acesso, concorrência, formulários, visual, acessibilidade). Usar quando pedirem revisão de diff, PR ou auditoria; não usar para implementar.
---

# Revisão de diff ou PR

## Regras

Confira só o que o diff toca. A regra completa vive no link.

1. Sessão: há `fetch` fora do `authApi`, token guardado ou `scope` faltando? [plataforma](../plataforma/SKILL.md)
2. Acesso: papel ou flag solto no JSX, rota de gestão sem `RequireRole`? [navegação](../../patterns/navegacao.md)
3. Privacidade: dado de pessoa em `localStorage`, console ou monitoramento? [dados](../../patterns/dados.md)
4. Concorrência: rascunho se perde em releitura, evento ou erro? Falta versão no envio? [dados](../../patterns/dados.md)
5. Contrato: mudou o que a tela espera do back? [entre módulos](../../references/entre-modulos.md)
6. Formulário: erro longo quebra o layout, foco não vai ao erro? [formulários](../../patterns/formularios.md)
7. Exclusão: falta confirmação, ou ela fecha durante o envio? [janelas](../../patterns/dialogos.md)
8. Carregamento: algo pula, pisca ou mostra vazio antes da hora? [carregamento](../../patterns/carregamento.md)
9. Animação: algo surge do nada, atrasa o clique ou ignora "reduzir movimento"? [animações](../../patterns/animacoes.md)
10. Visual: claro, escuro, 320 px, teclado e nome acessível? [aparência](../../patterns/ui.md) e [responsividade](../../patterns/responsividade.md)
11. Texto: aparece termo interno ou nome diferente do resto? [textos](../../patterns/textos.md)
12. Console limpo, testes do caso negado e do erro? [testes](../../patterns/testes.md)
13. `.agents/` e o tutorial da tela acompanham a mudança?

## Exemplar

- Achado: arquivo e linha, cenário que quebra, consequência e correção, do mais grave ao menos.

## Armadilhas

- Confirme cada achado no código; separe fato de suspeita.
- Não aponte estilo que o lint cobre, problema antigo fora do diff nem decisão registrada em [design](../../references/design.md) e [entre módulos](../../references/entre-modulos.md).

## Validar

- Rode a validação padrão do [AGENTS.md](../../AGENTS.md) e diga o que não pôde ser executado.
