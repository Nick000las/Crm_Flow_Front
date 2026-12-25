# 15. Aprove, edite ou assuma a resposta do bot

Série Como faz, turquesa. 39,1 s com voz estimada. Objetivo: mostrar que uma pessoa decide sobre a resposta do bot.
Tom: calmo, direto. Curvas: `power4.out` na chegada, `power3.inOut` na câmera, `power3.in` na saída.

## Planos (tempos presos às falas)

- f1: Tinta. Bolha do cliente ocupa 83% da largura; na segunda frase recua e chega "Conseguiu ver?".
- f2: o rascunho sobe; tudo apaga, menos o selo e a nota.
- f3: o cartão cresce e vira o fundo Névoa; os três botões saem dele, enormes.
- f4: volta ao rascunho; clique em Aprovar; vira mensagem na conversa.
- f5: volta ao rascunho; Editar; digita "Entregamos terça e quinta."; Enviar edição.
- f6: volta ao rascunho; Assumir; a pessoa escreve a própria resposta.
- f7: Tinta. O aviso de teste, sempre visível até aqui, cresce e vira a frase.
- f8: o ponto do aviso vira o ponto do símbolo; "Fale com a gente pelo direct."

## Proibido neste filme

"Bóti" na escrita; dizer que o bot atende sozinho; tirar o aviso com a interface em cena; insinuar uso com clientes reais.

## Componente composto

O kit não tem o rascunho em edição. Montado conforme `painel-do-rascunho.jsx` e `rascunho-textos.js`: campo, contador de 4096, Cancelar, Enviar edição.

## Revisão por imagem (4 exportações, uma com falas 20% mais longas)

- Entende sem som? Sim: pergunta, rascunho, três botões, três destinos.
- Corrigido: aviso de teste invisível sobre Tinta; botões estouravam o cartão; título encostava no cartão; bolhas cruzavam o aviso; texto editado empurrava a nota para a legenda.
- Fica: na edição, o texto completo fica cerca de 1 s parado; a abertura tem 3 s com pouca mudança.
- Inventado? Nada. O painel de edição segue o código.
- Diferença do 16: abre em Tinta com a bolha enorme; volta sempre ao mesmo rascunho; fecha com o símbolo.
