/**
 * @file Textos da seção "Custo por mês" da tela Uso de IA (S2-H03).
 */
export const TEXTOS_CUSTOS = Object.freeze({
  titulo: 'Custo por mês',
  descricao: 'IA e mensagens aprovadas da Meta. Só aparecem os meses com uso.',
  semUso: 'Nenhum uso nos últimos 12 meses.',
  carregando: 'Carregando custos…',
  colunaMes: 'Mês',
  colunaIa: 'IA',
  colunaMarketing: 'Marketing',
  colunaUtilidade: 'Utilidade',
  colunaAutenticacao: 'Autenticação',
  colunaMeta: 'Meta (estimado)',
  colunaTotal: 'Total',
  semValor: '—',
  parcial: 'Parcial: há mensagens de categoria sem valor informado.',
  avisoDoValor: 'Valor informado por você, não é a fatura da Meta.',
  semValorInformado:
    'Sem valor informado, mostramos só a quantidade de mensagens. Informe quanto você paga por mensagem para ver o custo estimado.',
  semCategoria: (quantidade) => `${quantidade} sem categoria identificada (fora do custo)`,
  tituloValores: 'Valor por mensagem da Meta',
  descricaoValores:
    'Deixe vazio se não quiser estimar. Use o valor em reais da sua tabela de preços da Meta, até 4 casas (ex.: 0,3625).',
  rotuloMarketing: 'Marketing (R$)',
  rotuloUtilidade: 'Utilidade (R$)',
  rotuloAutenticacao: 'Autenticação (R$)',
  salvar: 'Salvar valores',
  salvando: 'Salvando…',
  salvo: 'Valores salvos.',
  erroSalvar: 'Não foi possível salvar os valores. Tente de novo.',
  valorInvalido: 'Use um valor em reais com até 4 casas, ex.: 0,3625.',
  mesSelecionado: 'Mês selecionado',
  ariaTabela: 'Custo por mês',
});
