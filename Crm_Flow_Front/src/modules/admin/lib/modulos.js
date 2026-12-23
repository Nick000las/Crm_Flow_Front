/**
 * @file Nome legível dos módulos contratáveis. A chave enviada à API não muda; só a exibição.
 */
const ROTULOS = Object.freeze({
  crm: 'CRM',
  kanban: 'Kanban',
  atendimento: 'Atendimento',
  automacoes: 'Automações',
  kanban_universal: 'Kanban',
  agenda: 'Agenda',
  agendamento: 'Agendamento',
  pagamento_inchat: 'Pagamento na conversa',
  estetica_capilar: 'Estética capilar',
  tatuagem: 'Tatuagem',
});

const RECURSOS = Object.freeze({
  'agenda.base': 'Agenda e horários',
  'atendimento.canal_whatsapp': 'Canal de WhatsApp',
  'atendimento.midia': 'Fotos, áudios e arquivos',
  'atendimento.ia': 'Bot com IA',
  'atendimento.inbox': 'Caixa de entrada da equipe',
  'crm.listas': 'Listas',
  'crm.layout': 'Layout da ficha',
  'crm.arquivo': 'Arquivar leads',
  'crm.atividades': 'Atividades',
  'crm.duplicidade': 'Duplicidade',
  'crm.regras': 'Regras',
  'crm.inatividade': 'Inatividade',
  'crm.massa': 'Edição em massa',
  'crm.cnpj': 'Consulta de CNPJ',
  'crm.distribuicao': 'Distribuição de leads',
  'crm.permissoes': 'Permissões por campo',
  'crm.score': 'Pontuação',
  'crm.lgpd': 'Privacidade (LGPD)',
  'crm.timeline': 'Histórico do lead',
  'crm.quadro_comercial': 'Quadro comercial',
  'crm.formularios': 'Formulários',
  'crm.forecast': 'Previsão de vendas',
  'crm.assistente': 'Assistente',
  'crm.catalogo': 'Catálogo',
  'crm.orcamentos': 'Orçamentos',
  'kanban_universal.quadros_entidade': 'Quadros de funil no Kanban',
  'kanban_universal.vinculo_entidade': 'Vínculo de cartões com o CRM',
});

/**
 * Recurso (flag) com nome legível. Chave nova sai como frase, sem o prefixo do módulo.
 *
 * @param {string} chave  ex.: `crm.listas`
 */
export function rotuloDoRecurso(chave) {
  if (RECURSOS[chave]) {
    return RECURSOS[chave];
  }

  const nome = String(chave ?? '')
    .split('.')
    .pop()
    .replaceAll('_', ' ');

  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

/**
 * Chave desconhecida sai capitalizada, para um módulo novo aparecer legível sem deploy.
 *
 * @param {string} chave
 */
export function rotuloDoModulo(chave) {
  if (ROTULOS[chave]) {
    return ROTULOS[chave];
  }

  const texto = String(chave ?? '');

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
