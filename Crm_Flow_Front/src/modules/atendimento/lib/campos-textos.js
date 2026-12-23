/**
 * @file Catálogo de textos da aba "Dados que pergunta" das Configurações do Atendimento (CFG-05).
 */
export const TEXTOS_CAMPOS = Object.freeze({
  titulo: 'Dados que o bot pergunta',
  descricao: 'Marque os dados que o bot deve pedir na conversa e gravar no CRM.',
  obrigatoriedade: (rotulo) => `Obrigatoriedade de ${rotulo}`,
  obrigatorio: 'Obrigatório',
  opcional: 'Opcional',
  sensivel: 'Sensível',
  resumo: (total, obrigatorios) => `${total} marcados, ${obrigatorios} obrigatórios`,
  acimaDoLimite: (limite) => `Marque até ${limite} campos.`,
  salvo: 'Campos salvos. O bot já usa a lista na próxima resposta.',
  soDono: 'Só o proprietário da conta escolhe os campos que o bot coleta.',
  carregando: 'Carregando os campos…',
  semAcaoDeEditar:
    'O bot ainda não pode "Editar pessoas" no CRM. Enquanto essa ação não for liberada, ele não grava nenhum dado.',
  liberarAcao: 'Liberar agora',
  liberando: 'Liberando…',
  outrosTitulo: 'Outros dados do CRM',
  outrosAjuda: 'O bot ainda não pode gravar estes. Marcar um já libera no CRM.',
  liberado: (campo) => `${campo} liberado para o bot. Salve para ele começar a perguntar.`,
  vazios: Object.freeze({
    assistente_desligado: Object.freeze({
      titulo: 'O bot não tem acesso ao CRM',
      descricao: 'Sem esse acesso, o bot não grava dados no CRM. Fale com o suporte para ativar.',
    }),
    crm_indisponivel: Object.freeze({
      titulo: 'CRM indisponível',
      descricao: 'A coleta de campos precisa do módulo CRM ativo na sua conta.',
    }),
    nenhum_liberado: Object.freeze({
      titulo: 'Nenhum campo liberado para o bot',
      descricao:
        'Em Permissões por campo, no CRM, libere a edição dos campos que o bot pode preencher.',
    }),
  }),
  liberarCampos: 'Abrir permissões por campo',
});
