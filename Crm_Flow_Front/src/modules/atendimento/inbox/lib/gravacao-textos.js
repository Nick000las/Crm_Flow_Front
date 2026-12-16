/** @file Textos da gravação de áudio no compositor (S2-G06). */
const mm = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export const TEXTOS_GRAVACAO = Object.freeze({
  gravar: 'Gravar áudio',
  gravando: 'Gravando',
  pedindo: 'Permita o uso do microfone no navegador para gravar.',
  parar: 'Parar e ouvir',
  cancelar: 'Cancelar gravação',
  grupo: 'Gravação de áudio',
  dica: 'Esc cancela a gravação.',
  iniciou: 'Gravação iniciada.',
  terminou: 'Gravação pronta. Ouça antes de enviar.',
  cancelou: 'Gravação cancelada.',
  limitePerto: (restante) => `A gravação para sozinha em ${restante} segundos.`,
  limiteAtingido: (maximo) => `Limite de ${mm(maximo)} atingido. Ouça antes de enviar.`,
  tempo: mm,
  erros: Object.freeze({
    sem_suporte: 'Este navegador não permite gravar áudio. Anexe um arquivo de áudio.',
    sem_formato:
      'Este navegador grava num formato que o WhatsApp não aceita. Use o Firefox, o Safari ou um Chrome atualizado, ou anexe um arquivo de áudio.',
    recusado:
      'O acesso ao microfone foi negado. Libere o microfone nas permissões do site e tente de novo.',
    sem_microfone: 'Nenhum microfone foi encontrado neste aparelho.',
    ocupado: 'O microfone está em uso por outro programa. Feche-o e tente de novo.',
    curta: 'A gravação ficou muito curta. Segure um pouco mais.',
    falhou: 'Não foi possível gravar o áudio. Tente de novo.',
  }),
});
