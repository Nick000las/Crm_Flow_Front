/**
 * @file Catálogo de textos da configuração guiada do bot (S2-G10, CFG-01).
 */
export const TEXTOS_GUIADA = Object.freeze({
  titulo: 'Ligar o bot em poucos passos',
  descricao:
    'São cinco passos. Marcamos cada um quando ele fica pronto; você pode voltar, pular e continuar depois.',
  soDono: 'Só o proprietário da conta liga o bot.',
  carregando: 'Conferindo o que já está pronto…',
  erro: 'Não foi possível ler o estado da configuração.',
  navegacao: 'Passos da configuração guiada',
  progresso: (n, total) => `${n} de ${total} passos resolvidos`,
  situacao: Object.freeze({
    concluido: 'Concluído',
    pulado: 'Pulado',
    pendente: 'Pendente',
    desconhecido: 'Conferindo',
  }),
  passo: (n) => `Passo ${n}`,
  passoDe: (n, total) => `Passo ${n} de ${total}`,
  pronto: 'Pronto.',
  irParaPasso: (n) => `Ir para o passo ${n}`,
  descartarTitulo: 'Descartar o texto não salvo?',
  descartarDescricao: 'O que você escreveu sobre a empresa e não salvou será perdido.',
  descartarConfirmar: 'Descartar texto',
  continuarEditando: 'Continuar editando',
  descartando: 'Descartando…',
  voltarParaGuiada: 'Voltar à configuração guiada',
  voltar: 'Voltar',
  proximo: 'Próximo',
  pular: 'Pular este passo',
  desfazerPulo: 'Voltar a tratar como pendente',
  avisoDoPulo:
    'Pular deixa o bot sem esta parte. Você pode voltar depois, mas o bot pode responder pior até lá.',
  confirmarPulo: 'Pular mesmo assim',
  cancelarPulo: 'Cancelar',
  passos: Object.freeze({
    canal: {
      titulo: 'Conectar o WhatsApp',
      texto:
        'Conecte o número de WhatsApp da empresa e deixe-o ativo. Sem ele, o bot não tem por onde responder.',
      acao: 'Conectar número',
      feito: 'Há um número ativo e conectado.',
    },
    empresa: {
      titulo: 'Dados da empresa',
      texto:
        'Conte o que a empresa faz e quando chamar alguém da equipe. Se quiser, escolha também o nome e o tom do bot.',
      acao: 'Escolher nome e tom',
      acaoExtra: 'Cidades e promessas proibidas',
      feito: 'O texto sobre a empresa está preenchido.',
    },
    modelo: {
      titulo: 'Escolher um exemplo de rotina',
      texto:
        'Comece por um exemplo pronto para o seu tipo de negócio. Você confere, ajusta e ativa: o bot só usa rotina ativa.',
      acao: 'Ver exemplos de rotina',
      feito: 'Há ao menos uma rotina ativa.',
      paraAtivar: 'Você já tem rotina salva, mas ela está desativada e o bot não a usa.',
      ativar: 'Ativar agora',
      ativarRotina: (titulo) => `Ativar agora: ${titulo}`,
      ativando: 'Ativando…',
    },
    teste: {
      titulo: 'Testar a conversa',
      texto:
        'Converse como se fosse o cliente e veja o que o bot faria. Nada vai ao WhatsApp. Depois, marque que testou ou rode os testes salvos.',
      acao: 'Conversar com o bot',
      acaoExtra: 'Abrir testes salvos',
      marcar: 'Já testei',
      desmarcar: 'Desmarcar teste',
      feito: 'Os testes rodaram ou você marcou que testou.',
    },
    ligar: {
      titulo: 'Ligar o bot',
      texto:
        'Conferimos a configuração antes de ligar. Se houver problema, mostramos o que corrigir.',
      feito: 'O bot está ligado e escreve respostas para a equipe aprovar.',
    },
  }),
  pulados: (nomes) => `Você pulou: ${nomes}. O bot vai ligar sem essas partes.`,
  liOsAvisos: 'Li os avisos e quero ligar assim mesmo',
  ligar: 'Ligar o bot',
  ligando: 'Ligando…',
  nenhumNumeroLigado:
    'O bot foi ligado, mas nenhum número está ativo para ele responder. Ative um número e volte aqui.',
  verNumeros: 'Ver números',
  iaParada: 'O bot ainda não pode responder',
  ligado: 'Bot ligado. Ele escreve as respostas e a sua equipe aprova antes de enviar.',
  erroLigar: 'Não foi possível terminar de ligar o bot. Tente de novo.',
  recusado: 'Conferimos de novo e o bot não foi ligado. Nada foi alterado.',
  recusadoOuroResumo: 'Um teste do sistema falhou (lista acima).',
  recusadoBloqueios: (n) =>
    `${n} ${n === 1 ? 'problema na configuração impede' : 'problemas na configuração impedem'} de ligar. Corrija os itens da conferência acima e confira de novo.`,
  recusadoOuro:
    'Um teste do sistema falhou na última vez. Corrija e rode os testes de novo para poder ligar.',
  abrirTestes: 'Abrir testes salvos',
  motivo: Object.freeze({
    papel: 'Só o proprietário da conta liga o bot.',
    ia_parada: 'A inteligência artificial está parada. Veja o motivo no alto desta tela.',
    sem_canal: 'Conecte um número de WhatsApp (passo 1) antes de ligar.',
    sem_conferencia: 'Aguarde a conferência da configuração.',
    bloqueio: 'Há problema que bloqueia. Corrija os itens acima e confira de novo.',
    ouro_reprovado:
      'Um teste do sistema falhou na última vez. Corrija e rode de novo em Testes salvos.',
    avisos: 'Marque que leu os avisos para ligar.',
  }),
  card: Object.freeze({
    titulo: 'Ligue o seu bot de atendimento',
    texto: 'Conecte o WhatsApp, escolha um exemplo para o seu negócio, teste e ligue.',
    acao: 'Começar a configuração guiada',
    acaoCurta: 'Começar',
    dispensar: 'Agora não: esconder este convite',
  }),
});
