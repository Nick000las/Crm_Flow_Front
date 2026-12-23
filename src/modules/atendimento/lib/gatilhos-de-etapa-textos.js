/**
 * @file Textos da seção "Etapas do funil" (S2-A09): parar o bot ao entrar numa etapa e rotina
 * preferida por etapa. Português simples; "Funil" e "Etapa".
 */

export const TEXTOS_GATILHOS = Object.freeze({
  carregando: 'Carregando as etapas dos funis…',
  erroCarregarTitulo: 'Não foi possível carregar as etapas',
  soDono: 'Só o proprietário da conta pode alterar as etapas que param o bot.',
  intro:
    'Escolha em quais etapas o bot para e a equipe assume. Para religar, use "Devolver ao bot" na conversa.',
  semFunisTitulo: 'Nenhum funil ainda',
  semFunisDescricao: 'Crie um funil no CRM para configurar as etapas.',
  semRotinas: 'Para sugerir uma rotina por etapa, ative uma em Rotinas.',
  abrirRotinas: 'Abrir Rotinas',
  etapa: 'Etapa',
  pararBot: 'Parar o bot',
  rotinaPreferida: 'Rotina preferida',
  nenhuma: 'Nenhuma',
  ganho: 'Ganho',
  perdido: 'Perdido',
  rotinaIndisponivel:
    'A rotina escolhida foi desativada ou excluída. O bot ignora esta preferência até você escolher outra.',
  ignorados: (n) =>
    n === 1
      ? '1 configuração antiga apontava para uma etapa que não existe mais e foi ignorada.'
      : `${n} configurações antigas apontavam para etapas que não existem mais e foram ignoradas.`,
  rotinasInativas: 'Há etapas com uma rotina que não está mais ativa.',
  limpar: 'Limpar',
  limpando: 'Limpando…',
  salvo: 'Etapas do funil salvas.',
  erroSalvarTitulo: 'Não foi possível salvar',
  conflito: 'Outra pessoa salvou enquanto você editava. Recarregue e refaça a mudança.',
  recarregar: 'Recarregar',
  tentarDeNovo: 'Tentar de novo',
  ultimaMudanca: (por, quando) =>
    por ? `Última mudança de ${por}, em ${quando}.` : `Última mudança em ${quando}.`,
  contextoDaEtapa: (etapa, funil) => `na etapa ${etapa} do funil ${funil}`,
  rotuloRotina: (etapa, funil) => `Rotina preferida da etapa ${etapa} do funil ${funil}`,
});
