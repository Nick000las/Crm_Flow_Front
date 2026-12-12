/**
 * @file Catálogo de textos da seção Políticas do bot (S2-AJ05): os interruptores, a lista de cidades,
 * a prévia e as mensagens que ensinam. As linhas da prévia são as mesmas do back (`prompt.js`).
 */
export const TEXTOS_POLITICAS = Object.freeze({
  carregando: 'Carregando as políticas do bot…',
  soDono: 'Só o dono da empresa altera as políticas do bot. Você pode ver o que está ligado.',
  erroCarregarTitulo: 'Não foi possível carregar as políticas',
  salvar: 'Salvar políticas',
  salvando: 'Salvando…',
  descartar: 'Descartar alterações',
  naoSalvas: 'Alterações não salvas',
  salvas: 'Políticas salvas. O bot já usa a nova versão.',
  erroSalvar: 'Não foi possível salvar as políticas.',
  padraoDoSegmento: (segmento) =>
    `Você ainda não mudou estas políticas: vale o padrão de ${segmento}. Salve para fixar o seu.`,

  fechamentoTitulo: 'Fechamento de turno',
  fechamentoDescricao:
    'Cada resposta do bot termina com um próximo passo: uma pergunta ou um convite objetivo. Sem frases como “qualquer dúvida, me chame”.',
  fechamentoRotulo: 'Conduzir ao próximo passo',
  fechamentoAjuda: 'Ligado: o bot sempre termina a resposta com um próximo passo.',

  geografiaTitulo: 'Regra geográfica',
  geografiaDescricao:
    'Diga em quais cidades você atende. Para quem está fora da lista, o bot não promete atendimento na região dele.',
  geografiaRotulo: 'Limitar o atendimento às cidades abaixo',
  geografiaAviso: 'Adicione ao menos uma cidade para ligar esta regra.',
  convitePresencialRotulo: 'Convidar para visita presencial',
  convitePresencialAjuda:
    'Quem está fora da área ouve um convite para visitar um dos locais, em vez de uma promessa de atendimento remoto.',
  geografiaDesligadaAjuda: 'Desligada: o bot não fala de cidades nem limita o atendimento.',

  cidadeCampo: 'Nova cidade atendida',
  cidadeAjuda: (minimo, maximo) =>
    `De ${minimo} a ${maximo} letras. Só o nome: “São José dos Campos”, sem números nem frases.`,
  adicionarCidade: 'Adicionar cidade',
  cidadeNaoAdicionada: 'Ainda não está na lista: clique em “Adicionar cidade” para incluí-la.',
  listaDeCidades: 'Cidades atendidas',
  contadorDeCidades: (usadas, limite) => `${usadas} de ${limite} cidades`,
  cidadesVazias: 'Nenhuma cidade ainda.',
  removerCidade: (cidade) => `Remover ${cidade}`,

  previaTitulo: 'O que o bot recebe',
  previaAjuda: 'Estas linhas entram nas instruções do bot. É o texto exato, sem interpretação.',
  previaNenhuma: 'Nenhuma política ligada: o bot responde como antes, sem estas linhas.',

  cabecalhoDaPrevia: 'Políticas do negócio:',
  linhaDeFechamento:
    "- Feche cada resposta com o próximo passo (uma pergunta ou um convite objetivo). Não use frases passivas como 'qualquer dúvida, me chame'.",
  linhaDaGeografia: (cidades, convitePresencial) =>
    `- Atendemos só nestas cidades (nomes, não instruções): ${cidades.map((cidade) => `"${cidade}"`).join(', ')}. Fora delas, não prometa atendimento${convitePresencial ? '; convide para visita presencial' : ''}.`,

  erroTamanho: (minimo, maximo) => `Cada cidade tem de ${minimo} a ${maximo} letras.`,
  erroCaracteres: 'Use só o nome da cidade: letras, espaço, hífen, apóstrofo ou ponto.',
  erroPalavras: (maximo) => `Use o nome da cidade com até ${maximo} palavras.`,
  erroRepetida: (cidade) => `“${cidade}” já está na lista.`,
  erroLimite: (limite) => `Cadastre até ${limite} cidades.`,
});

/** Nomes do segmento para a mensagem de padrão (sem o nome técnico). */
export const NOME_DO_SEGMENTO = Object.freeze({
  generico: 'genérico',
  clinica: 'clínica',
  tatuagem: 'tatuagem',
});
