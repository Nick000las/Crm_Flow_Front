/**
 * @file Textos da inatividade por funil (B3): seletor na tela de Inatividade e coluna de
 * dias no editor de status do pipeline.
 */

export const TEXTOS_INATIVIDADE = Object.freeze({
  rotuloPipeline: 'Funil',
  ajudaPipeline: 'Os dias valem só para o funil escolhido.',
  pipelineNaoEncontrado: 'Este funil não existe mais ou não é da sua empresa.',
  voltarAoPadrao: 'Voltar ao funil padrão',
  colunaDias: 'Esfria após',
  ajudaColunaDias: 'Esfria após: dias sem interação até o lead esfriar. Vazio = não esfria.',
  statusFinal: 'Etapa final não esfria',
  dias: 'dias',
  salvo: 'Dias de inatividade salvos.',
});

/** aria-label do campo de dias de um status. */
export function rotuloDosDias(status) {
  return `Dias sem interação até ${status} esfriar`;
}
