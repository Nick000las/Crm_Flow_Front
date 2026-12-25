---
name: videos
description: Padrão dos vídeos, capas, posts e carrosséis do Matiz para o Instagram, com as skills de cada etapa, os moldes das séries e a conferência. Usar para criar ou mudar material em tooling/marketing/ ou docs/marketing/.
---

# Vídeos e artes do Matiz

## Regras

Na ordem. Os números de cada série, do movimento e do som estão em [padrão dos vídeos](../../references/videos.md); os comandos, em [LEIAME](../../../tooling/marketing/LEIAME.md).

1. **Ideia:** escolha público, motivo e série, e escreva a peça em uma frase. Se precisar de "e também", são dois vídeos. Skills `ad-creative` e `social`.
2. **Fato:** ache o recurso em `docs/marketing/funcionalidades.md` e leia a seção do que não podemos afirmar. Não invente número, cliente, campo nem botão.
3. **Molde:** crie com `node kit/criar.mjs SERIE NN-nome "Nome"`. Não comece de página em branco nem copie outro vídeo.
4. **Plano:** complete o `SPEC.md` antes de animar: planos, três adjetivos e o que é proibido. Skills `motion-art-direction` e `shot-composition`.
5. **Texto:** escreva 2 ou 3 opções de cada frase e corte vício de IA. Skills `copywriting` e `no-ai-slop`.
6. **Animação:** troque as peças do molde por `UI.*` e anime na linha do tempo. Skills `hyperframes`, `gsap-timeline` e `choreograph`.
7. **Som:** poucos efeitos, só em ação visível; a virada da trilha cai no `momento` do `som.json`. Skills `real-sound` e `beat-sync-editing`.
8. **Revisão:** gere a folha de quadros e olhe a imagem, no mínimo duas rodadas. Skill `review-animations` para movimento estranho.
9. **Entrega:** exporte, complete a ficha, ponha no `calendario.json` e rode `node kit/fichas.mjs`.

O que dá a cara aos vídeos:

- Abra o quadro 0 com frase ou produto, nunca com vinheta ou logotipo.
- Mostre um componente do sistema por vez, em 70% a 90% da largura; tela inteira só para situar, por até 1 s.
- Faça o cursor ou o objeto causar cada mudança, e leve a câmera até o resultado.
- Use uma frase curta por vez, parada enquanto se lê, terminada no ponto da cor da série.
- Dê ao ponto da marca um papel na história: marcador, dado ou porta para a próxima cena.
- Varie abertura, enquadramento, transição e fecho entre vídeos vizinhos.
- Em peça de WhatsApp ou bot, mantenha "Demonstração em ambiente de teste" legível.
- Copie das referências só a estrutura; nunca arte, frase ou logotipo.

Voz:

- Só narre com voz que o usuário ouviu e aprovou em amostra curta. Vozes já reprovadas: Kokoro e Piper.
- Escreva o roteiro como se fala ("pra", "tá") e a legenda na grafia normal ("para a").
- Marque `aviso_ia` na ficha: o Instagram exige o rótulo.

## Exemplar

- Mudo: `tooling/marketing/filmes/01-arrastou-avancou/index.html`
- Narrado: `tooling/marketing/filmes/31-etapa-boa-tem-uma-pergunta/index.html`
- Carrossel: `tooling/marketing/artes/carrosseis/01-monte-seu-funil/arte.html`

## Armadilhas

- As skills citadas ficam na máquina, fora do repositório; origem no [LEIAME](../../../tooling/marketing/LEIAME.md). Sem elas, siga a referência.
- Conselho de skill que não vale aqui: emoji, quique, isca de comentário, prova numérica, depoimento e "teste grátis".
- Não use login, telemetria, envio nem voz paga do HyperFrames.
- `kit/ui.css` e `kit/ui.js` são gerados: mude `kit/ui-fonte/` e rode `node kit/ui-montar.mjs`.
- Trabalho longo não fica em `/tmp`: reiniciar a máquina apaga.
- Medir volume não substitui ouvir: diga na entrega se ninguém ouviu.

## Validar

- `node kit/conferir.mjs NN-nome`, em `tooling/marketing/`: duração, cor, movimento, som, ficha e palavras proibidas.
- `npx hyperframes@0.10.69 check --json`, na pasta do vídeo: sem erro.
- Folha de quadros e capa olhadas por imagem; `pnpm lint` se mudou o kit.
