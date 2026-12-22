/**
 * @file Textos da aba "Link de agendamento" do cadastro da agenda (S3-B01): ligar, copiar,
 * desligar e revogar o link público de autoagendamento.
 */
export const TEXTOS_LINK_PUBLICO = Object.freeze({
  titulo: 'Link de agendamento',
  descricao:
    'Um endereço público para o cliente escolher o serviço, o dia e o horário livre e agendar sozinho. Começa desligado: só funciona depois que você liga.',
  comoFunciona: Object.freeze([
    'O cliente vê só os serviços e os horários livres, nunca a agenda ocupada nem outros clientes.',
    'A reserva entra na agenda já confirmada, com a confirmação, o lembrete e a ficha que você configurou.',
    'Agendar pelo link não move o negócio no funil.',
  ]),
  semPermissao: 'Só o dono e o master ligam, copiam e revogam o link de agendamento.',
  erro: 'Não foi possível carregar os links de agendamento.',
  vazio: 'Nenhum link ligado ainda.',
  novo: 'Ligar um link',
  escopo: 'Para quem',
  escopos: Object.freeze({
    empresa: 'Toda a empresa',
    unidade: 'Uma unidade',
    profissional: 'Um profissional',
  }),
  recurso: 'Unidade ou profissional',
  escolherRecurso: 'Escolha…',
  faltouRecurso: 'Escolha a unidade ou o profissional.',
  semRecursoDoTipo: 'Não há recurso ativo desse tipo no cadastro.',
  ligar: 'Ligar',
  ligando: 'Ligando…',
  ligado: 'Ligado',
  desligado: 'Desligado',
  religar: 'Ligar de novo',
  desligar: 'Desligar',
  copiar: 'Copiar link',
  abrir: 'Abrir',
  revogar: 'Revogar',
  endereco: (nome) => `Endereço do link de ${nome}`,
  copiado: 'Link copiado.',
  copiarManual: 'Não deu para copiar sozinho: o link está selecionado, use Ctrl+C.',
  sucessoLigado: 'Link ligado.',
  sucessoDesligado: 'Link desligado. O endereço continua o mesmo se você ligar de novo.',
  sucessoRevogado: 'Link revogado. Quem tiver o endereço antigo não agenda mais.',
  recursoInativo: 'O recurso está inativo: a página não abre até você reativá-lo.',
  confirmarRevogar: Object.freeze({
    titulo: 'Revogar este link?',
    descricao:
      'O endereço deixa de funcionar para sempre. Se ligar de novo, sai um endereço novo e você precisará divulgá-lo outra vez.',
    rotulo: 'Revogar',
    pendente: 'Revogando…',
  }),
});
