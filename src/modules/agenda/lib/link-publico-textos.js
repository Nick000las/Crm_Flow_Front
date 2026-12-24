/**
 * @file Textos da aba "Link de agendamento" do cadastro da agenda (S3-B01): ligar, copiar,
 * pausar e excluir o link público de autoagendamento.
 */
export const TEXTOS_LINK_PUBLICO = Object.freeze({
  titulo: 'Link de agendamento',
  descricao:
    'Um endereço público para o cliente escolher o serviço, o dia e o horário livre e agendar sozinho. Só funciona depois que você cria o link; dá para pausar e reativar no mesmo endereço, ou excluir de vez.',
  comoFunciona: Object.freeze([
    'O cliente vê só os serviços e os horários livres, nunca a agenda ocupada nem outros clientes.',
    'O agendamento entra na agenda já confirmado, com a confirmação, o lembrete e a ficha que você configurou.',
    'Agendar pelo link não move o negócio no funil.',
  ]),
  semPermissao: 'Só o proprietário pode criar, pausar e excluir o link de agendamento.',
  erro: 'Não foi possível carregar os links de agendamento.',
  vazio: 'Nenhum link criado ainda.',
  vazioDescricao: 'Crie o primeiro abaixo e envie o endereço aos clientes.',
  novo: 'Criar um link',
  escopo: 'Para quem',
  escopos: Object.freeze({
    empresa: 'Toda a empresa',
    unidade: 'Uma unidade',
    profissional: 'Um profissional',
  }),
  recurso: 'Unidade ou profissional',
  escolherRecurso: 'Escolha…',
  faltouRecurso: 'Escolha a unidade ou o profissional.',
  semRecursoDoTipo: 'Não há cadastro ativo desse tipo.',
  ligar: 'Criar link',
  ligando: 'Criando…',
  ligado: 'Ativo',
  desligado: 'Pausado',
  religar: 'Reativar',
  desligar: 'Pausar',
  copiar: 'Copiar link',
  abrir: 'Abrir',
  revogar: 'Excluir link',
  endereco: (nome) => `Endereço do link de ${nome}`,
  copiado: 'Link copiado.',
  copiarManual: 'Não deu para copiar sozinho: o link está selecionado, use Ctrl+C.',
  sucessoLigado: 'Link ativo.',
  sucessoDesligado: 'Link pausado. O endereço continua o mesmo ao reativar.',
  sucessoRevogado: 'Link excluído. Quem tiver o endereço antigo não agenda mais.',
  recursoInativo: 'O cadastro está inativo: a página não abre até você reativá-lo.',
  confirmarRevogar: Object.freeze({
    titulo: 'Excluir este link?',
    descricao:
      'O endereço deixa de funcionar para sempre. Um link novo terá outro endereço, que precisará ser divulgado outra vez.',
    rotulo: 'Excluir link',
    pendente: 'Excluindo…',
  }),
});
