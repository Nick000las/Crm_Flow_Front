# Kit de interface do Matiz

Componentes do produto em HTML e CSS puros, para animar com GSAP. Veja todos em `ui.html` (`ui.html?escuro` mostra o tema escuro).

```html
<link rel="stylesheet" href="ui.css" />
<script src="ui.js"></script>
<div id="palco"></div>
<script>
  palco.innerHTML = UI.cartao({ nome: 'Marina Couto', valor: 47600, id: 'c1' });
</script>
```

- Cada função recebe um objeto e devolve HTML. Sem dados, usa um exemplo fictício completo.
- Todas aceitam `id`, `classe`, `largura` (número em px ou texto) e `estilo`.
- Medidas em px reais do produto. No vídeo, aumente com `transform: scale()` no elemento de fora.
- Valor em número vira `R$ 8.900,00`. Texto é escapado; só `conteudo` e `rodape` recebem HTML.
- Sem rede, transição, animação, `Date` ou sorteio. Quem anima é a timeline.
- Tema escuro: classe `ui-escuro` em um elemento de fora.
- `ui.css` e `ui.js` são gerados a partir das classes do produto: não edite à mão. Ajuste de cena vai no CSS da composição.
- Omitir partes pode. Trocar rótulo, criar campo, botão ou número que a tela não tem, não.

## Negócios

| Função                                 | Dados                                                                                                                                       | Partes para animar                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `cartao`                               | `nome, descricao, email, telefone, valor, responsavel, esfriando` (dias)`, estado` (`repouso`, `sobre`, `arrastando`, `origem`, `destaque`) | `.ui-cartao__valor`, `__nome`, `__acoes`                  |
| `coluna`                               | `nome, contagem, soma, cartoes[], estado` (`destino`)`, altura`                                                                             | `.ui-coluna__soma`, `__contagem`, `.ui-cartao`            |
| `quadro`                               | `colunas[], altura`                                                                                                                         | `.ui-coluna`, `.ui-cartao`                                |
| `faixas`                               | `sobre` (`ganhou`, `perdeu`)                                                                                                                | `.ui-faixas__ganhou`, `__perdeu`                          |
| `editorEtapas`                         | `funil, etapas[], soLista`                                                                                                                  | `.ui-etapa`                                               |
| `etapa` / `etapaPainel` / `corDaEtapa` | `nome, cor, chance, estado` (`renomeando`, `arrastando`) / `cor`                                                                            | `.ui-etapa`, `.ui-campo__valor`                           |
| `motivoPerda`                          | `nome, motivos[], escolhido` (índice)                                                                                                       | `.ui-motivo__opcao`, `__confirmar`                        |
| `contato`                              | `negocio, nome, valor, etapa, tarefa, telefone, agendamentos[], historico[]`                                                                | `.ui-contato__valor`, `__tarefa`, `__telefone`, `__secao` |

## Dia a dia

| Função                   | Dados                                                                                             | Partes para animar         |
| ------------------------ | ------------------------------------------------------------------------------------------------- | -------------------------- |
| `tarefa`                 | `tipo, titulo, notas, quando, quem, estado` (`aberta`, `atrasada`, `feita`)                       | `.ui-tarefa`, `.ui-caixa`  |
| `tarefas` / `novaTarefa` | `titulo, itens[]` / `tipo, titulo, notas, quando`                                                 | `.ui-tarefa` / `.ui-campo` |
| `painel`                 | `tipo` (`atrasados`, `esfriando`, `agenda`, `conversas`, `funil`)                                 | veja `ui.html`             |
| `indicadores`            | `itens[]`                                                                                         | veja `ui.html`             |
| `historico` / `evento`   | `itens[{tipo, data, texto}]`; tipos: Conversas, Atividades, Agendamentos, Orçamentos, Formulários | `.ui-evento`               |
| `alteracoes`             | `itens[]` com `mudancas: [campo, antes, depois]`                                                  | veja `ui.html`             |

## Orçamento e previsão

| Função                     | Dados                                                                                                                    | Partes para animar                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `orcamento` / `orcamentos` | `numero, situacao` (`rascunho`, `enviado`, `aceito`, `recusado`)`, total, itens[{nome, conta, valor}]` / `versoes[]`     | `.ui-orcamento__item`, `__total`, `__situacao`                     |
| `orcamentoEditor`          | `itens[{nome, quantidade, preco, desconto}], desconto, teto, busca, achados[], foco` (`busca`, `quantidade`, `desconto`) | `.ui-orc-editor__total`, `__descontos`, `.ui-orc-item`, `.ui-teto` |
| `avisoTeto`                | `teto, itens`                                                                                                            | `.ui-teto`                                                         |
| `previsaoNumeros`          | `realizado, provavel, tudo, vendidos, abertos, empilhado`                                                                | `.ui-previsao__valor`                                              |
| `previsaoGrafico`          | `meses[{mes, realizado, provavel, tudo, atual}], largura, altura, teto`                                                  | `.ui-grafico__barra` (`scaleY`, origem na base), `__traco`         |
| `acerto`                   | `porcento, situacao, tom, faixa, texto`                                                                                  | `.ui-acerto__numero`                                               |
| `acertoGrafico`            | `meses[{mes, previsto, realizado}]`                                                                                      | `.ui-grafico__barra`, `__porcento`                                 |

O editor soma sozinho e mostra o aviso quando `desconto` passa de `teto`. Não há pedido de aprovação de desconto: acima do teto, o sistema não salva.

## Atendimento

| Função                  | Dados                                                                                                                                 | Partes para animar                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `conversa`              | `nome, telefone, responsavel, etiquetas[], bot` (`ativo`, `calado`)`, itens[], rodape` (`rascunho`, `respostas`, `compositor`, vazio) | `.ui-bolha`, `.ui-rascunho`, `.ui-respostas`                |
| `bolha`                 | `de` (`cliente`, `equipe`, `bot`)`, autor, texto, hora, tique` (`pendente`, `enviado`, `entregue`, `lido`)`, fonte`                   | `.ui-bolha__texto`, `__tique`                               |
| `acontecimento` / `dia` | `ic, texto, detalhe, hora` / `texto`                                                                                                  | elemento inteiro                                            |
| `compositor`            | `texto, foco, simples`                                                                                                                | `.ui-compositor__texto`, `__enviar`, `.ui-cursor-texto`     |
| `respostasRapidas`      | `itens[{atalho, titulo, texto}], ativo`                                                                                               | `.ui-resposta`                                              |
| `rascunhoBot`           | `texto, teclas`                                                                                                                       | `.ui-rascunho__aprovar`, `__editar`, `__assumir`, `__texto` |
| `sugestaoBot`           | `texto`                                                                                                                               | `.ui-sugestao__aprovar`, `__rejeitar`                       |
| `conversaNaLista`       | `nome, previa, situacao, etiquetas[], etapa, valor, naoLida`                                                                          | `.ui-linha-conversa__situacao`, `__ponto`                   |
| `autonomia`             | `acoes[{nome, nivel}]`; níveis: Faz sozinho, Pede minha aprovação, Passa para a equipe, Nunca faz                                     | `.ui-autonomia__nivel`                                      |

"Faz sozinho" só vale para consultas, como horários livres. O que o bot escreve ao cliente passa pela aprovação da equipe.

## Leads, agenda e equipe

| Função                           | Dados                                                                                                            | Partes para animar                                      |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `busca`                          | `texto, grupos[{titulo, itens[{nome, modulo, ic}]}], ativo`                                                      | `.ui-busca__valor`, `__item`                            |
| `passosImportacao`               | `atual` (1 a 4)                                                                                                  | `.ui-passo`                                             |
| `importarMapear`                 | `arquivo, linhas, colunas[{nome, campo, amostras}], destaque`                                                    | `.ui-mapear__linha`, `__campo`                          |
| `importarRevisar`                | `validas, total, erros[{linha, coluna, motivo}]`                                                                 | `.ui-revisar__validas`, `__erro`                        |
| `importarResultado`              | `feitas, total, criadas, atualizadas, ignoradas, erros`                                                          | `.ui-resultado__barra`, `__valor`                       |
| `formularioPublico`              | `nome, titulo, secoes[{titulo, campos[]}], preenchidos, obrigatorios, enviado`                                   | `.ui-publica__nome`, `.ui-campo`, `.ui-publica__enviar` |
| `agendaPublica`                  | `etapa` (`servico`, `horario`, `escolhido`, `confirmado`)`, servico, dia, hora, marcada, nome, telefone, aceite` | `.ui-opcao--servico`, `--dia`, `--hora`                 |
| `listaLeads` / `linhaLead`       | `leads[]` / `nome, email, telefone, origem, etapa, responsavel, marcado`                                         | `.ui-lead`, `.ui-lead__responsavel`                     |
| `barraSelecao` / `editarEmMassa` | `quantos` / `quantos, alterar, responsavel, lista, ativa`                                                        | `.ui-selecao__editar`, `.ui-massa__aplicar`             |
| `cnpj`                           | `valor, estado` (`consultando`, `achou`)`, sugestoes[{campo, texto}]`                                            | `.ui-cnpj__buscar`, `__sugestao`, `__aplicar`           |
| `distribuicao` / `regra`         | `ligada, padrao, regras[]` / `ordem, nome, condicao, destino, ligada`                                            | `.ui-regra`, `.ui-regra__destino`                       |
| `permissoes`                     | `campos[{nome, operador, assistente}], destaque` (`'Telefone:assistente'`)                                       | `.ui-permissoes__valor`                                 |
| `cartaoEquipe` / `colunaEquipe`  | `titulo, prioridade, etiquetas[], prazo, prazoEstado, feitos, itens, estado` / `nome, cartoes[], limite, sobre`  | `.ui-cartao-equipe__checklist`, `__prazo`               |
| `checklist`                      | `itens[{texto, feito}]`                                                                                          | `.ui-checklist__barra`, `__item`                        |

O Ctrl K acha páginas, módulos e ações, não pessoas. O formulário público é um link pessoal de um lead que já existe.

## Montar, distribuir e atender em equipe

| Função                           | Dados                                                                                                                                              | Partes para animar                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `novoFunil` / `modeloFunil`      | `escolhido` (índice, `-1` sem escolha)`, nome, usados` / `nome, tipo, efeito, etapas[[nome, cor]], escolhido`                                      | `.ui-modelo`, `.ui-novo-funil__nome`, `.ui-novo-funil__criar`                                          |
| `novoGrupo` / `grupos`           | `nome, membros[[nome, marcado]], foco` / `itens[{nome, membros[]}]`                                                                                | `.ui-grupo__membro`, `.ui-grupo__criar`, `.ui-grupos__item`                                            |
| `novaRegraDistribuicao`          | `nome, condicoes[{campo, operador, valor}], destino` (`Grupo: X` ou `Usuário: X`)`, ligada`                                                        | `.ui-regra-nova__valor`, `.ui-regra-nova__destino`, `.ui-regra-nova__salvar`                           |
| `regrasDeCampo`                  | `itens[{campo, texto, sistema, ligada}]`                                                                                                           | `.ui-regras-campo__item`, `.ui-regras-campo__nova`                                                     |
| `novaRegraCampo`                 | `aba` (`etapa`, `campo`)`, marcadas[], campo, quando, entao, obriga, mostra`; a frase se escreve sozinha                                           | `.ui-regra-campo__opcao`, `.ui-regra-campo__campo`, `.ui-regra-campo__frase`, `.ui-regra-campo__criar` |
| `faltaPreencher`                 | `nome, destino, campos[]` (dados de `campo`)                                                                                                       | `.ui-falta__campo`, `.ui-falta__salvar`                                                                |
| `linkAgendamento` / `linkCriado` | `links[], para` (`Toda a empresa`, `Uma unidade`, `Um profissional`)`, quem, abas, textos` / `nome, url, ativo`                                    | `.ui-link-agenda__criar`, `.ui-link`, `.ui-link__copiar`, `.ui-link__url`                              |
| `pendencias` / `pendencia`       | `blocos[], aberto` (nome)`, colunas` / `nome` (`Atrasados`, `Sem previsão`, `Depois deste período`, `Sem valor`)`, numero, soma, provavel, aberto` | `.ui-pendencia`, `.ui-pendencia__numero`                                                               |
| `pendenciasLista`                | `titulo, linhas[{nome, etapa, valor, chance, data, responsavel, marcado}], marcados`                                                               | `.ui-atrasado`, `.ui-atrasado__data`, `.ui-atrasados__atualizar`                                       |
| `atualizarData`                  | `quantos, data, foco`                                                                                                                              | `.ui-atualizar-data__data`, `.ui-atualizar-data__salvar`                                               |
| `notaInterna`                    | `texto, colegas[]` (lista do @)`, avisa[], foco`                                                                                                   | `.ui-nota__colega`, `.ui-nota__avisa`, `.ui-nota__salvar`                                              |
| `notaDaConversa`                 | `texto, quem, hora, minha`                                                                                                                         | `.ui-nota-salva`                                                                                       |
| `transferirConversa`             | `para, nota, foco`                                                                                                                                 | `.ui-transferir__para`, `.ui-transferir__nota`, `.ui-transferir__enviar`                               |

- Em `conversa`, `itens` aceita `{ nota: {} }`. A transferência é `{ acontecimento: { ic: 'arrow-right-left', texto: 'Rafael Nunes transferiu para Bianca Prado', detalhe: 'o recado', hora: '20:33' } }`.
- `agendaPublica` aceita `privacidade: true`, que mostra o aviso que a tela real tem antes do aceite.
- As origens de lead de fábrica são Tráfego pago, Orgânico, Indicação, WhatsApp, Instagram, Importação, Outro e Evento. Não há "Feira": use Evento.
- "Quantidade de peças" é um campo que a empresa cria, não vem pronto.
- Grupo e regra são dois diálogos: a regra aponta para um grupo que já existe.
- Em `transferirConversa`, escreva `para` como no produto: `Bianca Prado · 4 de 15`, ou `Bianca Prado · ausente · 4 de 15`. Não existe "disponível" ali.

## Peças

`botao` (`tipo, tamanho, icone, texto, tecla, estado: sobre | desligado`), `selo` (`tom, texto`), `etiqueta` (`cor, texto`), `avatar` (`nome, tom`), `campo` (`rotulo, valor, dica, ajuda, tipo, estado: foco | erro, cursor`), `caixa`, `radio`, `chave`, `tecla`, `aviso` (`texto`), `dialogo` (`titulo, subtitulo, conteudo, rodape`), `abas` (`itens[], ativa`), `icone` (`nome, tamanho`).

`cursor` (`tipo: seta | mao, tamanho`), `janela` e `celular` (`conteudo, altura`) são molduras de vídeo, não telas do produto.

Para digitar um texto, anime o conteúdo de `.ui-campo__valor` e deixe `.ui-cursor-texto` logo depois.

Fonte Geist (OFL) e ícones Lucide (ISC), embutidos.
