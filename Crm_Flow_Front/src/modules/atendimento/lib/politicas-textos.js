/**
 * @file Textos das políticas do bot (S2-AJ05): as cidades atendidas ("Sobre a empresa"), a chave do
 * próximo passo ("Jeito de conversar"), a prévia e as mensagens que ensinam. As linhas da prévia são as mesmas do back (`prompt.js`).
 */
export const TEXTOS_POLITICAS = Object.freeze({
  carregando: 'Carregando as cidades atendidas…',
  erroCarregarTitulo: 'Não foi possível carregar as cidades atendidas',
  salvas: 'Cidades salvas. O bot já usa a nova lista.',

  fechamentoRotulo: 'Terminar com um próximo passo',
  fechamentoAjuda:
    'Cada resposta termina com uma pergunta ou um convite, sem frases como “qualquer dúvida, me chame”.',

  geografiaTitulo: 'Cidades atendidas',
  geografiaLigadaAjuda: 'Para quem é de outra cidade, o bot não promete atendimento.',
  geografiaRotulo: 'Atender só algumas cidades',
  geografiaAviso: 'Adicione ao menos uma cidade para salvar.',
  convitePresencialRotulo: 'Convidar para visita presencial',
  convitePresencialAjuda:
    'Quem é de outra cidade recebe um convite para visitar um dos seus locais.',
  geografiaDesligadaAjuda: 'Desligado: o bot não limita o atendimento por cidade.',

  cidadeCampo: 'Nova cidade atendida',
  cidadeAjuda: (minimo, maximo) =>
    `De ${minimo} a ${maximo} letras. Só o nome: “São José dos Campos”, sem números nem frases.`,
  adicionarCidade: 'Adicionar cidade',
  cidadeNaoAdicionada: 'Ainda não está na lista: clique em “Adicionar cidade” para incluí-la.',
  listaDeCidades: 'Sua lista',
  contadorDeCidades: (usadas, limite) => `${usadas} de ${limite} cidades`,
  cidadesVazias: 'Nenhuma cidade ainda.',
  removerCidade: (cidade) => `Remover ${cidade}`,

  previaTitulo: 'Ver detalhes técnicos',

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
