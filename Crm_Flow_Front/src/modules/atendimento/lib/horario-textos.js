/**
 * @file Catálogo de textos da seção Horário das Configurações do Atendimento (EQP-01).
 */
export const TEXTOS_HORARIO = Object.freeze({
  soDono: 'Só o proprietário da conta altera o horário de atendimento.',
  carregando: 'Carregando o horário…',
  fuso: 'Fuso da empresa:',
  fusoAjuda: 'Os horários e feriados valem neste fuso.',

  semanaTitulo: 'Horário semanal',
  semanaDescricao:
    'Quando há alguém da equipe para atender. Se o fim for menor que o início, o turno segue até o dia seguinte.',
  semHorario:
    'Sem nenhum intervalo, o bot considera que sempre há alguém disponível, e os feriados não têm efeito.',
  fechado: 'Fechado',
  inicio: 'Início',
  fim: 'Fim',
  ate24: 'Até o fim do dia (24:00)',
  doIntervalo: (numero, dia) => ` do intervalo ${numero} de ${dia}`,
  adicionarIntervalo: 'Adicionar intervalo',
  em: (dia) => ` em ${dia}`,
  removerIntervalo: (numero, dia) => `Remover intervalo ${numero} de ${dia}`,
  terminaNoDiaSeguinte: (dia) => `Termina no dia seguinte (${dia}).`,
  limiteDeIntervalos: (limite) => `Limite de ${limite} intervalos por dia.`,
  salvarSemana: 'Salvar horário',
  descartarSemana: 'Descartar horário',
  semanaSalva: 'Horário salvo.',

  feriadosTitulo: 'Feriados',
  feriadosDescricao:
    'No feriado, os turnos que começariam nele não abrem. Um turno iniciado na véspera segue até o fim.',
  semFeriados: 'Nenhum feriado cadastrado.',
  feriado: (numero) => `Feriado ${numero}`,
  data: 'Data',
  nome: 'Nome',
  doFeriado: (numero) => ` do feriado ${numero}`,
  repetir: 'Repetir todo ano',
  adicionarFeriado: 'Adicionar feriado',
  removerFeriado: (numero) => `Remover feriado ${numero}`,
  limiteDeFeriados: (limite) => `Limite de ${limite} feriados.`,
  salvarFeriados: 'Salvar feriados',
  descartarFeriados: 'Descartar feriados',
  feriadosSalvos: 'Feriados salvos.',

  salvando: 'Salvando…',
  alteracoesNaoSalvas: 'Você tem alterações não salvas',
  semAlteracoes: 'Nenhuma alteração pendente',
  descartarDescricao:
    'Você tem alterações não salvas no horário de atendimento. Se continuar, elas serão perdidas.',
});
