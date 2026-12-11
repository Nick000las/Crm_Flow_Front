/**
 * @file Textos da inatividade por funil: seletor e resumo somente leitura em Configurações →
 * Inatividade, o link "Editar no funil" (S2-010) e o campo de dias do painel da etapa.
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
  naoEsfria: 'Não esfria',
  editarNoFunil: 'Editar no funil',
  ondeEditar: 'Dias para esfriar e probabilidade de cada etapa se editam no editor do funil.',
  resumo:
    'Dias sem interação por etapa para marcar o lead como Esfriando. Todo dia, a partir das 8h, o responsável recebe no sino quantos leads dele estão esfriando; os sem responsável vão para o dono.',
});

/** aria-label do campo de dias de um status. */
export function rotuloDosDias(status) {
  return `Dias sem interação até ${status} esfriar`;
}
