/**
 * @file Catálogo de textos da seção Rotinas das Configurações do Atendimento (S2-A02): linguagem do
 * dono, sem termos técnicos, com mensagens de erro que dizem o que fazer.
 */
export const TEXTOS_ROTINAS = Object.freeze({
  titulo: 'Rotinas do bot',
  descricao:
    'Uma rotina ensina o bot a conduzir um assunto do começo ao fim, do seu jeito. Escreva em linguagem comum.',
  carregando: 'Carregando as rotinas…',
  soDono: 'Só o proprietário da conta cria e altera as rotinas do bot.',
  novaRotina: 'Nova rotina',
  contagem: (total, limite, ativas, limiteAtivas) =>
    `${total} de ${limite} rotinas · ${ativas} de ${limiteAtivas} ativas`,
  erroCarregarTitulo: 'Não foi possível carregar as rotinas',
  erroCarregarAjuda: 'Suas rotinas continuam salvas. Tente de novo em instantes.',
  tentarDeNovo: 'Tentar de novo',

  vazioTitulo: 'Você ainda não tem rotinas',
  vazioDescricao:
    'Ensine o bot a conduzir um assunto, como indicar um produto ou responder a uma objeção. Comece por um exemplo pronto e ajuste do seu jeito. No fim, você escolhe se ela já começa ativa.',
  exemploRotulo: 'Exemplo pronto',
  usarExemplo: 'Usar este exemplo',
  usarExemploDe: (titulo) => `Usar este exemplo: ${titulo}`,
  exemplosTitulo: 'Exemplos prontos',
  exemplosAjuda:
    'Cada exemplo só preenche o formulário: nada é salvo nem ligado até você revisar, salvar e ativar.',
  exemplosCarregando: 'Carregando os exemplos…',
  exemplosErro: 'Não foi possível carregar os exemplos prontos. Você ainda pode começar do zero.',
  previaAoVivoBotao: 'Ver prévia do que o bot recebe',
  previaAoVivoEsconder: 'Esconder a prévia',
  previaAoVivoTitulo: 'Prévia do que o bot recebe',
  previaAoVivoIntro: 'O que o bot vai fazer com esta rotina. Nada é salvo.',
  previaDesatualizada: 'Você mudou o texto depois desta prévia. Toque em "Atualizar prévia".',
  segmentoRotulo: 'Filtrar os exemplos por tipo de negócio',
  exemplosVisiveis: (total) => (total === 1 ? '1 exemplo à vista' : `${total} exemplos à vista`),
  verExemplos: 'Ver exemplos prontos',
  esconderExemplos: 'Esconder exemplos prontos',
  exemploFerramentas: 'Ações sugeridas:',
  exemploSemFechamento: 'Não fecha venda: só conversa e sugere, e você aprova.',
  comecarDoZero: 'Começar do zero',

  quandoUsarRotulo: 'Quando usar:',
  semFerramentas: 'Só conversa',
  ferramentasDaRotina: (nomes) => `Pode: ${nomes}`,
  acoesDaRotina: (titulo) => `Ações da rotina ${titulo}`,
  alternarAtiva: (titulo) => `Rotina ${titulo} ativa`,
  editar: 'Editar',
  apagar: 'Excluir',
  historico: 'Histórico',
  fecharHistorico: 'Fechar histórico',
  ativadaAviso: (titulo) => `Rotina "${titulo}" ativada. O bot já pode usá-la.`,
  desativadaAviso: (titulo) => `Rotina "${titulo}" desativada. O bot deixa de usá-la.`,
  desfazer: 'Desfazer',
  desfeitoAviso: (titulo) => `Pronto, a rotina "${titulo}" voltou ao que era.`,
  apagarTitulo: 'Excluir esta rotina?',
  apagarDescricao: (titulo) =>
    `A rotina "${titulo}" será excluída e o bot deixa de usá-la. Isso não tem como desfazer. Se só quer pausar, desative a rotina.`,
  apagarConfirmar: 'Excluir rotina',
  apagarCancelar: 'Cancelar',
  apagando: 'Excluindo…',
  apagadaAviso: (titulo) => `Rotina "${titulo}" excluída.`,

  historicoTitulo: (titulo) => `Histórico da rotina ${titulo}`,
  historicoCarregando: 'Carregando o histórico…',
  historicoVazio: 'Ainda não há registros para esta rotina.',
  historicoErro: 'Não foi possível carregar o histórico.',
  acaoDoHistorico: Object.freeze({
    criada: 'Criada',
    editada: 'Editada',
    ativada: 'Ativada',
    desativada: 'Desativada',
    publicada: 'Publicada',
  }),
  historicoLinha: (versao, acao, por, quando) =>
    `Versão ${versao} · ${acao}${por ? ` por ${por}` : ''} em ${quando}`,

  assistenteTituloNova: 'Nova rotina',
  assistenteTituloEditar: 'Editar rotina',
  voltarParaLista: 'Voltar para a lista',
  verComoDesenho: 'Ver como desenho',
  editarDesenho: 'Desenho (avançado)',
  avancado: 'Avançado',
  avancadoAjuda:
    'A mesma rotina também pode ser montada como um desenho, passo por passo. Para a maioria dos casos, o texto basta.',
  apagaDesenhoTitulo: 'Salvar o texto e apagar o desenho?',
  apagaDesenhoDescricao: (titulo) =>
    `A rotina "${titulo}" usa um desenho publicado. Ao salvar por aqui, o bot passa a seguir só este texto e o desenho é apagado. Isso não tem como desfazer.`,
  apagaDesenhoConfirmar: 'Salvar e apagar o desenho',
  passosRotulo: 'Passos do assistente',
  passoAtual: (numero, total) => `Passo ${numero} de ${total}`,
  nomesDosPassos: Object.freeze([
    'Nome e quando usar',
    'Passo a passo',
    'O que pode fazer',
    'Revisar e salvar',
  ]),
  voltar: 'Voltar',
  continuar: 'Continuar',
  salvar: 'Salvar rotina',
  salvarEAtivar: 'Salvar e ativar',
  salvarDesativada: 'Salvar desativada',
  salvando: 'Salvando…',
  descartarTitulo: 'Descartar esta rotina?',
  salvaNova: (titulo) =>
    `Rotina "${titulo}" salva. Ela está desativada: ative na lista quando quiser que o bot a use.`,
  salvaEAtiva: (titulo) => `Rotina "${titulo}" salva e ativada. O bot já pode usá-la.`,
  salvaSemAtivar: (titulo, motivo) =>
    `A rotina "${titulo}" foi salva, mas não foi ativada. ${motivo}`,
  salvaEditada: (titulo) => `Rotina "${titulo}" atualizada.`,
  nascerDesativada:
    'Salve e ative para o bot já usar esta rotina, ou salve desativada e ative depois, na lista.',
  exemploAplicado:
    'Exemplo preenchido. Leia, ajuste o que quiser e siga os passos. Nada vale até você salvar e ativar.',
  introPasso: 'Sobre o exemplo',
  introTitulo: (titulo) => `Sobre o exemplo "${titulo}"`,
  introOQueFaz: 'O que este exemplo faz',
  introAjustar: 'O que você deve ajustar antes de ativar',
  introRodape:
    'Nada foi salvo ainda. Nos próximos passos você pode mudar qualquer texto; a rotina só vale depois de salvar e ativar.',
  introContinuar: 'Entendi, ver o formulário',

  titulo1Rotulo: 'Nome da rotina',
  titulo1Ajuda: 'Um nome curto que só você vai ver. Ex.: Orçamento de serviço.',
  quandoUsarRotulo2: 'Quando o bot deve usar esta rotina',
  quandoUsarAjuda:
    'Diga em uma frase quando a conversa pede esta rotina. Ex.: Quando o cliente pedir orçamento ou preço de um serviço.',
  passosRotuloCampo: 'Passo a passo',
  passosAjuda:
    'Escreva o que o bot deve fazer, em ordem, como explicaria a um atendente novo. Ex.: 1. Pergunte o nome. 2. Pergunte o perfil. 3. Pergunte o prazo. 4. Só no fim, sugira a próxima ação.',
  opcoesAvancadas: 'Opções avançadas',
  opcoesAvancadasAjuda: 'Quando a rotina termina e o que acontece depois.',
  quandoTerminaRotulo: 'Quando a rotina termina (opcional)',
  quandoTerminaAjuda: 'Ex.: Quando tiver nome, perfil e prazo do cliente.',
  aoTerminarRotulo: 'Ao terminar',
  aoTerminar: Object.freeze({
    voltar_ao_fluxo: 'Volta ao atendimento normal',
    transbordar: 'Passa para uma pessoa da equipe',
  }),
  contador: (usados, limite) => `${usados} de ${limite} caracteres`,
  contadorMinimo: (usados, minimo) => `${usados} (mínimo ${minimo})`,

  ferramentasTitulo: 'O que o bot pode fazer nesta rotina',
  ferramentasIntro:
    'Marque o que o bot pode fazer nesta rotina. Vale sempre o limite que você definiu em "O que o bot pode fazer".',
  ferramentasPiloto:
    'Por enquanto, tudo o que o bot escreve ou muda passa pela aprovação da equipe.',
  ferramentasVazioTitulo: 'Ainda não há ações para o bot usar',
  ferramentasVazioDescricao:
    'Por enquanto, a rotina funciona só com conversa: o bot segue o passo a passo e responde. Quando houver novas ações, elas aparecem aqui.',
  ferramentasErro: 'Não foi possível carregar as ações do bot.',
  autonomiaDaRotina: 'Nesta rotina',
  autonomiaLiberada: (rotulo) => `Você liberou: ${rotulo}`,
  autonomiaNaPratica: (rotulo) => `Na prática: ${rotulo}`,
  ferramentaBloqueada:
    'Esta ação está em "Nunca faz". O bot só a usa depois que você liberar em "O que o bot pode fazer".',
  ferramentaSumiu: (nome) => `A ação "${nome}" não existe mais. Tire-a da lista para poder salvar.`,
  tirarFerramenta: (nome) => `Tirar ${nome} da rotina`,
  autonomias: Object.freeze({
    bloqueado: 'Passa para a equipe',
    desligado: 'Nunca faz',
    sombra: 'Pede minha aprovação',
    autonomo: 'Faz sozinho',
  }),
  limiteFerramentas: (limite) => `Uma rotina aceita até ${limite} ações.`,

  revisarTitulo: 'Revise antes de salvar',
  revisarIntro: 'Confira se está do seu jeito. Nada vale até você salvar.',
  resumo: Object.freeze({
    nome: 'Nome',
    quandoUsar: 'Quando usar',
    passos: 'Passos',
    acoes: 'O que pode fazer',
    aoTerminar: 'Ao terminar',
    soConversa: 'Só conversa com o cliente.',
    semTexto: 'Ainda não preenchido',
  }),
  detalhesTecnicos: 'Ver detalhes técnicos',
  previaCarregando: 'Montando a prévia do que o bot recebe…',
  previaErro: 'Não foi possível montar a prévia. Seu texto continua aqui.',
  previaListaTitulo: 'O que o bot vê em toda mensagem',
  previaListaAjuda:
    'Só esta linha curta entra em todas as conversas, quando a rotina estiver ativa.',
  previaDetalheTitulo: 'O que o bot recebe quando a conversa pede esta rotina',
  previaDetalheAjuda: 'O passo a passo completo só entra quando o bot decide usar esta rotina.',
  tokens: (quantidade) => `Cerca de ${quantidade} tokens`,
  atualizarPrevia: 'Atualizar prévia',
  ferramentaIndisponivel: 'Ainda não funciona: libere em "O que o bot pode fazer".',

  erroNoPasso: (passo) => `Corrija o que está marcado no passo ${passo}.`,
  erroSalvarGeral: 'Não foi possível salvar a rotina. Seu texto continua aqui.',
  erroEstadoDaRotina: 'Não foi possível mudar a rotina.',
  versaoDesatualizada:
    'Outra pessoa salvou esta rotina antes de você. Volte para a lista, abra a rotina de novo e refaça a sua mudança.',
  verVersaoAtual: 'Voltar para a lista e recarregar',
  tituloRepetido: 'Já existe uma rotina com este nome. Escolha outro nome para diferenciar.',
  limiteDeRotinas: (limite) =>
    `Você chegou a ${limite} rotinas. Exclua uma que não usa para criar outra.`,
  limiteDeAtivas: (limite) => `Já há ${limite} rotinas ativas. Desative uma para ativar esta.`,

  erroTituloObrigatorio: (minimo) =>
    `Dê um nome à rotina, com pelo menos ${minimo} caracteres. Ex.: Orçamento de serviço.`,
  erroTituloLongo: (limite) => `Use um nome mais curto, com até ${limite} caracteres.`,
  erroQuandoUsarCurto: (minimo) =>
    `Diga quando o bot deve usar esta rotina, com pelo menos ${minimo} caracteres. Ex.: Quando o cliente pedir orçamento.`,
  erroQuandoUsarLongo: (limite) =>
    `Resuma em até ${limite} caracteres. Os detalhes vão no passo a passo.`,
  erroPassosCurto: (minimo) =>
    `Escreva o passo a passo com pelo menos ${minimo} caracteres. Ex.: 1. Pergunte o nome. 2. Pergunte o prazo.`,
  erroPassosLongo: (limite) =>
    `O passo a passo passou de ${limite} caracteres. Encurte o texto ou divida em duas rotinas.`,
  erroQuandoTerminaLongo: (limite) => `Resuma em até ${limite} caracteres.`,
  erroFerramentasMuitas: (limite) =>
    `Uma rotina aceita até ${limite} ações. Tire algumas da lista.`,
  erroAoTerminar: 'Escolha o que acontece quando a rotina termina.',
});
