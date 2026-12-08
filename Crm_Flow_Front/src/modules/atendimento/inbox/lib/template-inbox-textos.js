/**
 * @file Textos do envio de template pelo inbox (S1-F04).
 */
export const TEXTOS_TEMPLATE_INBOX = Object.freeze({
  abrir: 'Enviar template',
  titulo: 'Enviar template',
  descricao: 'Mensagem aprovada pela Meta, a única que sai fora da janela de 24 horas.',
  campo: 'Template',
  escolha: 'Escolha o template',
  carregando: 'Carregando templates…',
  semTemplates:
    'Nenhum template aprovado neste número. O dono cadastra em Atendimento > Templates.',
  conferindo: 'Preenchendo as variáveis…',
  preenchidoPeloCrm: 'Preenchido pelo CRM',
  variavel: (posicao) => `Variável {{${posicao}}}`,
  link: (texto) => `Final do link do botão "${texto}"`,
  enviar: 'Enviar ao cliente',
  enviando: 'Enviando…',
  cancelar: 'Cancelar',
  erroLista: 'Não foi possível carregar os templates',
  erroPrevia: 'Este template não pode ser enviado nesta conversa',
  erroEnvio: 'O template não foi enviado',
  naoSaiu: 'O envio falhou. Tente de novo.',
});
