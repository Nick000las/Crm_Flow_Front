/**
 * @file Textos da inatividade por pipeline (B3): seletor na tela de Inatividade e coluna de
 * dias no editor de status do pipeline.
 */

export const TEXTOS_INATIVIDADE = Object.freeze({
  rotuloPipeline: 'Pipeline',
  ajudaPipeline: 'Os dias valem só para o pipeline escolhido.',
  pipelineNaoEncontrado: 'Este pipeline não existe mais ou não é da sua empresa.',
  voltarAoPadrao: 'Voltar ao pipeline padrão',
  colunaDias: 'Esfria após',
  ajudaColunaDias: 'Esfria após: dias sem interação até o lead esfriar. Vazio = não esfria.',
  statusFinal: 'Status final não esfria',
  dias: 'dias',
  salvo: 'Dias de inatividade salvos.',
});

/** aria-label do campo de dias de um status. */
export function rotuloDosDias(status) {
  return `Dias sem interação até ${status} esfriar`;
}
