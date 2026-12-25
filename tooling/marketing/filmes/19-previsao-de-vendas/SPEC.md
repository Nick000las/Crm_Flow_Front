# 19 Previsão de vendas (Lançamento, azul, 57,4 s com voz estimada)

Objetivo: o dono vê que a previsão se confere em três momentos do mês e quer ver a tela.
Três palavras: exato, calmo, legível. A régua de fevereiro fica no alto do começo ao fim e o ponto azul é o dia de hoje. O chão muda de cor sem corte.
Tempos: todos saem de NARRA (assets/narracao.js); nenhum instante absoluto.

| Fala | Fundo e enquadramento      | O que acontece                                                    |
| ---- | -------------------------- | ----------------------------------------------------------------- |
| f1   | Tinta, "10" enorme         | a régua para no dia 10; "Quanto entra este mês?"                  |
| f2   | Névoa, planilha            | o palpite troca: 120, 180, 150 mil                                |
| f3   | Tinta, painel inteiro      | a célula abre e vira a previsão                                   |
| f4   | Tinta, aproximação         | "Já vendido." e depois "Provável."                                |
| f5   | Névoa, tabela              | valor vezes chance, linha a linha; soma 95.560                    |
| f6   | Névoa, lista vertical      | o ponto volta ao dia 1: "Antes."; Sem previsão e Sem valor        |
| f7   | Branco, gesto do cursor    | dia 15: "Durante."; três marcados, data única, Atrasados vai a 0  |
| f8   | Tinta, barras altas        | dia 28: "No fim."; previsto, realizado e 92%                      |
| f9   | Névoa, leitura             | clarão de foto no dia 1, segunda-feira; a nota do sistema em foco |
| f10  | Tinta, resposta            | o 10 volta com a mesma pergunta, agora com o valor provável       |
| f11  | Névoa, alinhado à esquerda | a régua vira linha; chamada e logotipo                            |

Contas: 47.600×40% + 58.700×40% + 88.400×60% = 19.040 + 23.480 + 53.040 = 95.560; cheio 194.700; vendidos 64.300.
Atrasados: 14.400 + 67.800 + 19.800 = 102.000; provável 77.310. Fechamento: 64.300 + 102.000 = 166.300; previsto 180.800; 92%.
Fatos: 01/02/2027 é segunda; 26/02/2027 é sexta. Período filtrado só em fevereiro. Clicar no mês abre a lista com valor, probabilidade e valor provável.
Proibido aqui: papéis e dias da semana rolando (são do 18), promessa de acerto, meta de vendas, seta subindo.

Revisão (3 rodadas por imagem, mais um teste com falas 20% mais longas):

- Sem som, a história se entende: pergunta, palpite, previsão, antes, durante, no fim, resposta.
- Corrigido: valores cortados na tabela; legenda em cima dos nomes dos meses e do valor provável; um segundo sem painel em f6; terceira linha de atrasados escondida.
- Aceito: a tabela de f5 é a menor letra do filme (cerca de 26 px), por isso a conta aparece grande no título; a legenda cruza as barras de f8 sem cobrir topo nem mês.
- Diferente do 18: abre em Tinta com número, chão que muda de cor sem corte, fecha alinhado à esquerda em Névoa.
