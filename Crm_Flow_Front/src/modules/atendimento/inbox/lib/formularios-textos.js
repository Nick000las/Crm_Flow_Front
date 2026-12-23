/**
 * @file Textos da anamnese pela conversa (S2-E02). Linguagem simples, sem "pipeline" nem "status".
 */
export const TEXTOS_FORMULARIOS = Object.freeze({
  acao: 'Enviar anamnese',
  acaoDescricao: 'Manda o formulário ao cliente pelo WhatsApp, com um link pessoal.',
  titulo: 'Enviar anamnese',
  descricao:
    'O cliente recebe um link pessoal para preencher o formulário. O link vale pelo prazo do formulário e aceita uma resposta.',
  escolha: 'Formulário',
  escolhaAjuda: 'Mostramos primeiro o que tem "anamnese" ou "ficha" no nome.',
  confirmar: 'Enviar',
  enviando: 'Enviando…',
  cancelar: 'Cancelar',
  erroEnviar: 'Não foi possível enviar a anamnese.',
  erroLista: 'Não foi possível carregar os formulários.',
  carregando: 'Carregando formulários…',
  reaproveitado: 'Este formulário já foi enviado há pouco. Aguarde 10 minutos para enviar de novo.',
  enviadoOk: 'Anamnese enviada ao cliente.',
  enviada: 'Anamnese enviada',
  enviadaEm: (data) => `Anamnese enviada em ${data}`,
  preenchida: 'Anamnese preenchida',
  preenchidaEm: (data) => `Anamnese preenchida em ${data}`,
  expirada: 'Link da anamnese expirou ou foi cancelado. Envie de novo para gerar outro.',
  situacaoIndisponivel: 'Situação da anamnese indisponível agora.',
  motivoSemPapel: 'Só o dono e os operadores podem enviar a anamnese.',
  motivoSemPessoa: 'Vincule a pessoa do CRM a esta conversa para enviar a anamnese.',
  motivoJanelaFechada:
    'O cliente não escreve há mais de 24 horas: ele precisa escrever antes para receber a anamnese.',
  motivoSemFormularios:
    'Não há formulário ativo no CRM. Crie um em Configurações do CRM, em Formulários.',
  secaoEnvios: 'Anamneses enviadas',
  semEnvios: 'Nenhuma anamnese enviada nesta conversa.',
  erroSituacao: 'Não foi possível ler as anamneses desta conversa.',
});
