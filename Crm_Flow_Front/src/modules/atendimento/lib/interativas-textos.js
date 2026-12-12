/**
 * @file Textos do bloco "Botões ou lista" do assistente de rotina (S2-A12, RESP-13): linguagem do
 * dono, com mensagens de erro que dizem o que fazer.
 */
export const TEXTOS_INTERATIVAS = Object.freeze({
  titulo: 'Botões ou lista (opcional)',
  ajuda:
    'Em um passo, o bot pode mandar uma mensagem com botões de resposta rápida ou uma lista de opções. O texto e as opções são exatamente os que você escrever aqui. Quando o cliente tocar, o bot recebe o texto da opção escolhida, como se ele a tivesse digitado.',
  comoUsar: 'Escreva no passo a passo quando usar cada uma, como "No passo 2, mande a mensagem 1".',
  limiteDoWhatsApp:
    'Limites do WhatsApp: até 3 botões de até 20 letras, ou uma lista de até 10 itens.',
  pilotoAviso:
    'No piloto, a mensagem vira rascunho: você vê as opções e aprova antes de o cliente receber.',
  vazio: 'Nenhuma mensagem com botões ou lista nesta rotina.',
  adicionar: 'Adicionar mensagem',
  adicionarBotoes: 'Adicionar botões',
  adicionarLista: 'Adicionar lista',
  limiteDeMensagens: (limite) => `Uma rotina aceita até ${limite} mensagens com botões ou lista.`,
  numero: (indice) => `Mensagem ${indice}`,
  codigoNoPasso: (indice) => `Use "mensagem ${indice}" no passo a passo para o bot lembrar dela.`,
  remover: (indice) => `Remover a mensagem ${indice}`,
  tipoRotulo: 'Tipo da mensagem',
  tipos: Object.freeze({ botoes: 'Botões', lista: 'Lista' }),
  tipoAjuda: Object.freeze({
    botoes: 'Até 3 botões. O cliente toca em um e a resposta chega na hora.',
    lista: 'Até 10 itens, cada um com descrição opcional. O cliente abre a lista e escolhe um.',
  }),
  corpoRotulo: 'Texto da mensagem',
  corpoAjuda: 'O que aparece acima dos botões ou da lista. Ex.: Qual plano combina mais com você?',
  rotuloDaListaRotulo: 'Nome do botão que abre a lista',
  rotuloDaListaAjuda: 'Ex.: Ver opções. Se deixar em branco, usamos "Ver opções".',
  opcoesTitulo: (tipo) => (tipo === 'botoes' ? 'Botões' : 'Itens da lista'),
  opcaoRotulo: (tipo, indice) => `${tipo === 'botoes' ? 'Botão' : 'Item'} ${indice}`,
  descricaoRotulo: (indice) => `Descrição do item ${indice} (opcional)`,
  adicionarOpcao: (tipo) => (tipo === 'botoes' ? 'Adicionar botão' : 'Adicionar item'),
  removerOpcao: (tipo, indice) => `Remover ${tipo === 'botoes' ? 'o botão' : 'o item'} ${indice}`,
  contagemDeOpcoes: (usadas, limite, tipo) =>
    `${usadas} de ${limite} ${tipo === 'botoes' ? 'botões' : 'itens'}`,
  contador: (usados, limite) => `${usados} de ${limite}`,
  contadorCaracteres: (usados, limite) => `${usados} de ${limite} caracteres`,

  previaTitulo: 'Como o cliente vai ver no WhatsApp',
  previaRotulo: (indice) => `Prévia da mensagem ${indice} no WhatsApp`,
  previaAviso: 'Prévia aproximada: o visual exato depende do aparelho do cliente.',
  previaListaAbre: 'Ao tocar em',
  previaVazia: 'Escreva o texto e as opções para ver a prévia.',
  previaOpcaoVazia: 'Opção sem texto',
  previaSemRotulo: 'Ver opções',
  previaRespostaDoCliente: 'O cliente toca em uma opção e o bot lê o texto dela.',

  erroCorpoVazio: 'Escreva o texto que aparece acima dos botões ou da lista.',
  erroCorpoLongo: (limite) => `O texto cabe em até ${limite} caracteres. Encurte um pouco.`,
  erroSemOpcoes: (tipo) =>
    tipo === 'botoes' ? 'Coloque pelo menos um botão.' : 'Coloque pelo menos um item na lista.',
  erroBotoesMuitos: (limite) =>
    `Botões aceitam até ${limite} opções. Para mais, troque o tipo para lista.`,
  erroItensMuitos: (limite) => `A lista aceita até ${limite} itens. Divida em duas mensagens.`,
  erroOpcaoVazia: 'Escreva o texto desta opção ou remova-a.',
  erroTituloBotaoLongo: (limite) =>
    `O texto do botão cabe em até ${limite} letras. Encurte ou use uma lista.`,
  erroTituloItemLongo: (limite) => `O texto do item cabe em até ${limite} letras. Encurte.`,
  erroDescricaoLonga: (limite) => `A descrição cabe em até ${limite} caracteres. Encurte.`,
  erroRotuloLongo: (limite) => `O nome do botão da lista cabe em até ${limite} letras.`,
  erroOpcaoRepetida:
    'Cada opção precisa de um texto diferente, para o bot saber qual o cliente tocou.',
  erroNoBloco: 'Corrija as mensagens com botões ou lista marcadas abaixo.',
});
