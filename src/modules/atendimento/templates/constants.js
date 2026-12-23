/**
 * @file Constantes dos templates do WhatsApp: estados, categorias, idiomas, botões e limites,
 * espelhados do back (`atendimento/templates/constants.js`).
 */
export const ESTADOS_DO_TEMPLATE = Object.freeze({
  RASCUNHO: 'rascunho',
  EM_APROVACAO: 'em_aprovacao',
  APROVADO: 'aprovado',
  REJEITADO: 'rejeitado',
  PAUSADO: 'pausado',
  DESATIVADO: 'desativado',
});

/** Rótulo e variante do `Badge` de cada estado (sempre com texto, nunca só cor). */
export const SELOS_DO_TEMPLATE = Object.freeze({
  rascunho: Object.freeze({ rotulo: 'Rascunho', variante: 'outline' }),
  em_aprovacao: Object.freeze({ rotulo: 'Pendente', variante: 'warning' }),
  aprovado: Object.freeze({ rotulo: 'Aprovado', variante: 'success' }),
  rejeitado: Object.freeze({ rotulo: 'Rejeitado', variante: 'destructive' }),
  pausado: Object.freeze({ rotulo: 'Pausado', variante: 'warning' }),
  desativado: Object.freeze({ rotulo: 'Desativado', variante: 'secondary' }),
});

export const ESTADOS_EDITAVEIS = Object.freeze(['rascunho', 'rejeitado']);

export const CATEGORIAS_DO_TEMPLATE = Object.freeze([
  Object.freeze({ valor: 'utility', rotulo: 'Utilidade' }),
  Object.freeze({ valor: 'marketing', rotulo: 'Marketing' }),
]);

export const IDIOMAS_DO_TEMPLATE = Object.freeze([
  Object.freeze({ valor: 'pt_BR', rotulo: 'Português (Brasil)' }),
  Object.freeze({ valor: 'en_US', rotulo: 'Inglês (EUA)' }),
  Object.freeze({ valor: 'es', rotulo: 'Espanhol' }),
]);

export const TIPOS_DE_BOTAO = Object.freeze({
  RESPOSTA_RAPIDA: 'resposta_rapida',
  URL: 'url',
  TELEFONE: 'telefone',
});

export const OPCOES_DE_BOTAO = Object.freeze([
  Object.freeze({ valor: 'resposta_rapida', rotulo: 'Resposta rápida' }),
  Object.freeze({ valor: 'url', rotulo: 'Abrir link' }),
  Object.freeze({ valor: 'telefone', rotulo: 'Ligar' }),
]);

export const LIMITES_DO_TEMPLATE = Object.freeze({
  NOME: 512,
  CORPO: 1024,
  CABECALHO: 60,
  RODAPE: 60,
  BOTOES: 10,
  BOTAO_TEXTO: 25,
  EXEMPLO: 128,
});

/** Com template pendente, a lista relê sozinha para mostrar a resposta da Meta. */
export const INTERVALO_DE_PENDENTES_MS = 30_000;
