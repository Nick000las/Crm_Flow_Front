/**
 * @file Catálogo de textos do gerador de link de WhatsApp com origem.
 */

export const TEXTOS_LINK_WHATSAPP = Object.freeze({
  acao: 'Gerar link de WhatsApp',
  titulo: 'Link de WhatsApp com origem',
  descricao:
    'Use este link no site, na bio, em QR Code e nas campanhas. Quem chamar por ele entra no CRM com a origem registrada.',
  campoNumero: 'Número do WhatsApp',
  ajudaNumero: 'Com código do país e DDD. Sem o código do país, usamos +55.',
  campoOrigem: 'Origem',
  ajudaOrigem: 'De onde vem este link. Aparece na pessoa e na oportunidade.',
  origemOutra: 'Outra origem…',
  origemEscolha: 'Escolha a origem',
  campoOrigemLivre: 'Nome da origem',
  ajudaOrigemLivre: 'Letras, números, - e _. Ex.: feira-2026.',
  campoMensagem: 'Mensagem inicial',
  ajudaMensagem:
    'O cliente envia esta mensagem ao abrir o WhatsApp. O código da origem some do texto que o atendente lê.',
  campoLink: 'Link gerado',
  copiar: 'Copiar link',
  copiado: 'Link copiado.',
  copiarManual: 'Não deu para copiar sozinho: o link está selecionado, use Ctrl+C.',
  abrir: 'Testar no WhatsApp',
  abrirAvisoAbaNova: ' (abre em nova aba)',
  fechar: 'Fechar',
  preencher: 'Escolha a origem para gerar o link.',
  semNumero: 'Informe o número do WhatsApp para gerar o link.',
  erroNumero: 'Informe o número com DDD (10 a 15 dígitos).',
  erroMensagemVazia: 'Escreva a mensagem inicial.',
  erroMensagemLonga: (limite) => `Use até ${limite} caracteres.`,
  erroOrigemVazia: 'Escolha ou informe a origem.',
  erroOrigemInvalida: 'Use letras, números, - e _ (até 40 caracteres).',
});
