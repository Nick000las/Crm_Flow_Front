/**
 * @file Textos do envio de template pelo inbox (S1-F04).
 */
export const TEXTOS_TEMPLATE_INBOX = Object.freeze({
  abrir: 'Enviar mensagem aprovada',
  titulo: 'Enviar mensagem aprovada',
  descricao:
    'Mensagem aprovada pela Meta, a única que o WhatsApp entrega depois de 24 horas sem o cliente escrever.',
  campo: 'Mensagem aprovada',
  escolha: 'Escolha a mensagem',
  carregando: 'Carregando mensagens…',
  semTemplates:
    'Nenhuma mensagem aprovada neste número. O dono cadastra em Atendimento > Mensagens aprovadas.',
  conferindo: 'Preenchendo as variáveis…',
  preenchidoPeloCrm: 'Preenchido pelo CRM',
  variavel: (posicao) => `Variável {{${posicao}}}`,
  link: (texto) => `Final do link do botão "${texto}"`,
  enviar: 'Enviar ao cliente',
  enviando: 'Enviando…',
  cancelar: 'Cancelar',
  erroLista: 'Não foi possível carregar as mensagens',
  erroPrevia: 'Esta mensagem não pode ser enviada nesta conversa',
  erroEnvio: 'A mensagem não foi enviada',
  naoSaiu: 'O envio falhou. Tente de novo.',
});
