/**
 * @file Catálogo de textos da configuração guiada do bot (S2-G10, CFG-01).
 */
export const TEXTOS_GUIADA = Object.freeze({
  titulo: 'Ligar o bot em poucos passos',
  descricao:
    'Cinco passos, uns 15 minutos. O estado de cada passo vem dos seus dados reais; você pode voltar, pular e retomar depois.',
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
        'Cadastre o canal do WhatsApp (número, identificador e token da Meta) e deixe-o ativo. Sem canal conectado o bot não tem por onde responder.',
      acao: 'Abrir Canais do WhatsApp',
      feito: 'Há um canal ativo com token.',
    },
    empresa: {
      titulo: 'Dados da empresa',
      texto:
        'Conte nas instruções o que a empresa faz, como atende e o que não prometer. Depois, se quiser, ajuste o nome e o tom do assistente.',
      acao: 'Abrir Instruções',
      acaoExtra: 'Abrir Persona',
      feito: 'As instruções da empresa estão preenchidas.',
    },
    modelo: {
      titulo: 'Modelo do segmento',
      texto:
        'Escolha um exemplo pronto para o seu segmento (clínica, estúdio de tatuagem ou qualquer negócio) e use-o como rotina. Você confere e ajusta antes de salvar.',
      acao: 'Escolher o modelo nas Rotinas',
      feito: 'Há ao menos uma rotina cadastrada.',
    },
    teste: {
      titulo: 'Testar no simulador',
      texto:
        'Converse como se fosse o cliente e veja o que o bot faria. Nada vai ao WhatsApp. Depois marque que testou ou rode os casos de teste.',
      acao: 'Abrir o Simulador',
      acaoExtra: 'Abrir Testes do bot',
      marcar: 'Já testei no simulador',
      desmarcar: 'Desmarcar teste',
      feito: 'Os casos rodaram ou você marcou que testou.',
    },
    ligar: {
      titulo: 'Ligar o bot',
      texto:
        'O Flow confere a configuração antes de ligar. Com problema que bloqueia, o bot não liga. Avisos pedem que você confirme a leitura.',
      feito: 'O bot está ligado e respondendo.',
    },
  }),
  pulados: (nomes) => `Você pulou: ${nomes}. O bot vai ligar sem essas partes.`,
  liOsAvisos: 'Li os avisos e quero ligar assim mesmo',
  ligar: 'Ligar o bot',
  ligando: 'Ligando…',
  ligado: 'Bot ligado. Ele já responde nos canais ativos.',
  erroLigar: 'Não foi possível ligar o bot. Nada foi alterado.',
  recusado: 'O Flow conferiu de novo e não ligou o bot. Nada foi alterado.',
  recusadoOuroResumo: 'Há caso de ouro reprovado nos testes (lista acima).',
  recusadoBloqueios: (n) =>
    `${n} ${n === 1 ? 'problema na configuração impede' : 'problemas na configuração impedem'} de ligar. Corrija os itens da conferência acima e confira de novo.`,
  recusadoOuro:
    'Caso de ouro reprovado na última execução dos testes impede de ligar. Corrija o bot e rode os casos de novo.',
  abrirTestes: 'Abrir Testes do bot',
  motivo: Object.freeze({
    papel: 'Só o proprietário da conta liga o bot.',
    sem_canal: 'Conecte um canal do WhatsApp (passo 1) antes de ligar.',
    sem_conferencia: 'Aguarde a conferência da configuração.',
    bloqueio: 'Há problema que bloqueia. Corrija os itens acima e confira de novo.',
    ouro_reprovado:
      'Um caso de ouro reprovou na última execução dos testes. Corrija o bot e rode os casos de novo em Testes do bot.',
    avisos: 'Marque que leu os avisos para ligar.',
  }),
  card: Object.freeze({
    titulo: 'Ligue o seu bot de atendimento',
    texto:
      'Conecte o WhatsApp, escolha o modelo do seu segmento, teste e ligue, em até 15 minutos.',
    acao: 'Começar a configuração guiada',
  }),
  linkConfiguracoes: 'Configuração guiada',
});
