# Som dos Reels da Matiz

Trilha, efeitos e voz sintetizados por nós: nenhum sample, nenhuma música de terceiros.

## Preparo

Python 3.12 com `numpy scipy soundfile kokoro-onnx onnx` (`faster-whisper` só para `--conferir`).

| Variável     | Para quê                               | Padrão                                           |
| ------------ | -------------------------------------- | ------------------------------------------------ |
| `MKT_VOZ`    | pasta com `kokoro.onnx` e `voices.bin` | `tooling/marketing/.cache/voz`                   |
| `MKT_FFMPEG` | executável do ffmpeg (só para medir)   | `tooling/marketing/.cache/ffmpeg`, depois o PATH |
| `MKT_ASR`    | modelo do faster-whisper               | `tooling/marketing/.cache/asr`                   |

Na primeira narração nasce `kokoro-duracoes.onnx` ao lado do modelo (mais 310 MB): é ele que dá o tempo de cada palavra.

## Fluxo

```bash
python voz.py falas.json saida/voz            # um WAV por linha + um JSON por linha (`<id>.json`)
python mixar.py projeto.json reel.wav --batidas batidas.json
python trilha.py --listar                     # estilos
python trilha.py --estilo pop_solar --dur 20 --semente 3 --saida t.wav --batidas t.json
python efeitos.py --listar                    # duração e pico de cada efeito
```

`falas.json`: `[{"id": "l1", "texto": "O CRM da sua equipe.", "voz": "pf_dora", "velocidade": 1.0}]`
(`fala` é opcional: a frase inteira na grafia em que deve soar).

`projeto.json` (arquivos de voz relativos a ele):

```json
{
  "dur": 20,
  "trilha": {
    "estilo": "lofi_manha",
    "bpm": 78,
    "semente": 1,
    "volume": 0.8,
    "secoes": [
      { "ate": 5, "energia": 0.35 },
      { "ate": 6, "corte": true },
      { "ate": 20, "energia": 0.85 }
    ]
  },
  "efeitos": [
    { "nome": "clique", "t": 3.2, "vol": 0.8, "pan": 0.2 },
    { "nome": "subida", "t": 6, "vol": 0.7, "ancora": "pico" }
  ],
  "voz": [{ "t": 0.4, "arquivo": "saida/voz/l1.wav", "vol": 1.0 }]
}
```

- `secoes`: `ate` é o fim do trecho em segundos; `energia` (0 a 1) decide quantos naipes tocam; `corte` cala a música. O andamento cede alguns por cento para cada fronteira cair em um tempo.
- `ancora: "pico"`: `t` vira o instante mais forte do efeito. Use em `subida`, `sopro_curto`, `sopro_longo`.
- `trilha: null` funciona. `volume` da trilha: 0,8 com voz; 1,0 sem voz.
- A mesma `semente` devolve a mesma música; troque-a para outra melodia no mesmo estilo.

O JSON de batidas traz `batidas`, `compassos`, `secoes`, `acordes` e `acorde_final`, em segundos.

## Estilos

| Estilo               | Clima                                       | bpm (faixa)     | Bom para                                      |
| -------------------- | ------------------------------------------- | --------------- | --------------------------------------------- |
| `lofi_manha`         | café, foco, sem pressa                      | 78 (70 a 88)    | rotina, dicas, bastidor                       |
| `pop_solar`          | otimista, aberto, claro                     | 112 (104 a 122) | anúncio de novidade, antes e depois           |
| `bossa_eletronica`   | brasileiro, elegante, ensolarado            | 72 (66 a 78)    | institucional leve, produto em uso            |
| `house_leve`         | movimento, confiança                        | 120 (116 a 124) | ritmo de vendas, cortes rápidos               |
| `piano_intimo`       | próximo, sincero, humano                    | 70 (62 a 80)    | história de cliente, manifesto, fala da marca |
| `percussao_corporal` | gente, equipe, mão na massa                 | 100 (92 a 112)  | equipe, lista de passos, cortes no ritmo      |
| `tensao_leve`        | inquieto, algo escapando                    | 92 (84 a 104)   | cena de problema, dado perdido, prazo         |
| `funk_minimal`       | malandro, direto, seguro                    | 102 (94 a 110)  | comparação, dica rápida, humor                |
| `ambiente_calmo`     | respiro, espaço, clareza                    | 66 (56 a 74)    | texto na tela, segurança, narração longa      |
| `marimba_curiosa`    | curioso, esperto, brincalhão                | 106 (98 a 118)  | pergunta, mito ou verdade, passo a passo      |
| `synth_noturno`      | noite, painel aceso, foco                   | 96 (88 a 108)   | tecnologia, relatórios, integrações           |
| `samba_leve`         | alegre, de casa, roda pequena               | 94 (86 a 102)   | comemoração, venda fechada, sexta-feira       |
| `baiao_digital`      | arretado, caminhante, regional sem fantasia | 104 (96 a 114)  | estrada, vendedor na rua, crescimento         |
| `folk_aberto`        | caloroso, honesto, estrada                  | 90 (82 a 104)   | depoimento, propósito, convite final          |

## Efeitos

| Efeito              | Uso                                         |
| ------------------- | ------------------------------------------- |
| `sopro_curto`       | transição rápida entre cenas                |
| `sopro_longo`       | transição ampla, troca de assunto           |
| `subida`            | cresce até a revelação; o pico é no fim     |
| `impacto_macio`     | chegada de título ou número, sem susto      |
| `batida_madeira`    | marca de tempo, ênfase seca                 |
| `arrastar`          | cartão ou janela que desliza                |
| `soltar`            | cartão encaixando na coluna                 |
| `clique`            | clique do cursor                            |
| `toque`             | dedo na tela do celular                     |
| `tecla`             | uma tecla                                   |
| `digitacao`         | frase sendo digitada, 1,6 s                 |
| `interruptor`       | chave que liga e desliga                    |
| `pop`               | item que aparece na tela                    |
| `bolha`             | item leve que surge, mais líquido que o pop |
| `plim`              | brilho em um detalhe, ideia                 |
| `aviso`             | lembrete ou notificação do sistema          |
| `sucesso`           | tarefa concluída, venda ganha               |
| `erro_suave`        | algo não deu certo, sem alarme              |
| `mensagem_enviada`  | mensagem que sai                            |
| `mensagem_recebida` | mensagem que chega                          |
| `vibracao`          | telefone vibrando na mesa                   |
| `papel`             | folha que se move                           |
| `papel_amassado`    | papel amassado, jeito antigo descartado     |
| `virada_pagina`     | página virada, próximo item                 |
| `marcador`          | marca-texto passando sobre a palavra        |
| `risco`             | lápis que risca ou sublinha                 |
| `carimbo`           | carimbo de aprovado                         |
| `relogio`           | dois segundos de relógio (tique, taque)     |
| `camera`            | foto, captura de tela                       |

## Vozes

Conferidas com transcrição automática (faster-whisper small), não por ouvido: antes de publicar, uma pessoa deve escutar.

| Voz        | Perfil medido                                                                                              | Uso                    |
| ---------- | ---------------------------------------------------------------------------------------------------------- | ---------------------- |
| `pf_dora`  | feminina, cerca de 180 Hz; a única com "Matiz" e todo o vocabulário da marca reconhecidos (menos "Kanban") | padrão, velocidade 1,0 |
| `pm_santa` | masculina, cerca de 150 Hz, a entonação mais variada; em um teste "lead" soou "líder"                      | histórias, 1,0         |
| `pm_alex`  | masculina, cerca de 142 Hz, mais regular; em um teste "A Matiz" soou "Amatis"                              | tutoriais, 1,0         |

- Velocidade boa: 0,95 a 1,1. Em 1,2 os erros de reconhecimento da `pf_dora` sobem de 2 para 5 em 63 palavras. Conte 2,8 palavras por segundo.
- Escreva frases curtas, uma ideia cada, com ponto final. Vírgula rende pausa curta.
- Evite: "Kanban" (prefira "quadro" ou "funil"), "online" seguido de vírgula (ganha um "i" no fim), siglas fora de `pronuncia.json`, sequência de siglas, datas como 12/03, CAIXA ALTA para dar ênfase.
- Reais, horas (14h30), porcentagens e números viram palavras sozinhos.
- Mudar `pronuncia.json` regrava falas já prontas e altera os tempos. Para um caso só, use `fala`.
- O começo de cada palavra vem do próprio modelo e chega de 0 a 90 ms depois do ataque real (em geral 40 ms).
