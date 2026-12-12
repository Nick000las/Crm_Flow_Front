/**
 * @file Textos da seção "Etapas do funil" (S2-A09): parar o bot ao entrar numa etapa e rotina
 * preferida por etapa. Português simples; "Funil" e "Etapa".
 */

export const TEXTOS_GATILHOS = Object.freeze({
  carregando: 'Carregando as etapas dos funis…',
  erroCarregarTitulo: 'Não foi possível carregar as etapas',
  soDono: 'Só o dono da conta pode alterar as etapas que param o bot.',
  intro:
    'A etapa do negócio e o bot são coisas separadas. Quando alguém da equipe move o card para uma etapa marcada com "Parar o bot", o bot para nas conversas abertas desse cliente e a conversa fica com a equipe; aparece no histórico da conversa e você devolve ao bot quando quiser, pelo botão "Devolver ao bot". Tirar o card da etapa não religa o bot. O bot nunca se cala sozinho: se ele próprio pedir para mover o card para uma etapa assim, alguém da equipe precisa aprovar.',
  introRotina:
    'A rotina preferida é uma sugestão ao bot quando o negócio está nesta etapa; ele ainda decide se ela se encaixa na conversa e nunca troca uma rotina que já está em andamento.',
  semFunisTitulo: 'Nenhum funil ainda',
  semFunisDescricao: 'Crie um funil no CRM para configurar as etapas.',
  semRotinas: 'Ative uma rotina em Rotinas para poder escolher',
  pararBot: 'Parar o bot ao entrar',
  rotinaPreferida: 'Rotina preferida',
  nenhuma: 'Nenhuma',
  ganho: 'Ganho',
  perdido: 'Perdido',
  rotinaIndisponivel:
    'A rotina escolhida foi desativada ou apagada. O bot ignora esta preferência até você escolher outra.',
  ignorados: (n) =>
    n === 1
      ? '1 configuração antiga apontava para uma etapa que não existe mais e foi ignorada. Salvar limpa a lista.'
      : `${n} configurações antigas apontavam para etapas que não existem mais e foram ignoradas. Salvar limpa a lista.`,
  salvar: 'Salvar etapas',
  salvando: 'Salvando…',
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
