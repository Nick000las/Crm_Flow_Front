/**
 * @file Catálogo de textos do bloco "Comportamento do bot" da seção Bot (S2-G09).
 */
export const TEXTOS_COMPORTAMENTO = Object.freeze({
  titulo: 'Comportamento nas conversas',
  descricao:
    'Ajustes finos de como o bot conversa. Tudo começa desligado; ligue um de cada vez e confira no simulador.',
  carregando: 'Carregando o comportamento do bot…',
  irritacao: 'Cliente irritado vai para a equipe',
  irritacaoAjuda:
    'Frases claras de irritação ("que absurdo", "péssimo atendimento") ou impaciência repetida passam a conversa para uma pessoa. Palavrão sozinho ou num elogio não conta.',
  citando: 'Responder citando a pergunta',
  citandoAjuda:
    'Quando o cliente manda várias mensagens seguidas, o bot responde citando a pergunta que está respondendo.',
  dividir: 'Dividir resposta longa',
  dividirAjuda:
    'Respostas longas saem em 2 ou 3 mensagens curtas, com uma pausa natural. Listas e preços nunca são cortados, e o limite de mensagens do bot é respeitado.',
  aindaEstaAi: 'Perguntar "ainda está aí?"',
  aindaEstaAiAjuda:
    'Se o cliente parar no meio de uma rotina, o bot manda uma única mensagem dentro das 24 horas. Não repete, para se o cliente voltar e respeita bloqueio, opt-out e conversa com a equipe.',
  minutos: 'Depois de quantos minutos sem resposta',
  minutosAjuda: (min, max) => `Entre ${min} e ${max} minutos.`,
  minutosForaDoLimite: (min, max) => `Informe um número inteiro entre ${min} e ${max}.`,
  texto: 'Mensagem',
  textoAjuda: (padrao) => `Em branco, vale a mensagem padrão: "${padrao}"`,
  textoLongo: (max) => `Use no máximo ${max} caracteres.`,
  contador: (usados, maximo) => `${usados}/${maximo}`,
  ligado: 'Ligado',
  desligado: 'Desligado',
  salvar: 'Salvar',
  salvando: 'Salvando…',
  descartar: 'Descartar',
  salvo: 'Comportamento do bot salvo.',
  conflito:
    'Outra pessoa salvou esta configuração enquanto você editava. Descarte e confira o que está valendo.',
});
