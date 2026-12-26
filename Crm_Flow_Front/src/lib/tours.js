/**
 * @file Definições declarativas de tutoriais interativos (Driver.js) por tela e helpers puros
 * para resolução por rota e filtragem de elementos visíveis no DOM.
 */

const SHELL_STEPS = Object.freeze([
  {
    element: '[data-tour="shell-rail"]',
    popover: {
      title: 'Módulos e páginas',
      description:
        'Todos os módulos e suas páginas ficam aqui, sempre visíveis: um clique leva a qualquer tela. Recolha o menu pelo ícone ao lado do logotipo para ganhar espaço.',
      side: 'right',
      align: 'start',
    },
  },
  {
    element: '[data-tour="shell-command-palette"]',
    popover: {
      title: 'Busca rápida e comandos',
      description:
        'Clique aqui ou pressione Ctrl+K (⌘K no Mac) para saltar para qualquer tela, trocar o tema ou abrir o tutorial sem tirar as mãos do teclado.',
      side: 'right',
      align: 'center',
    },
  },
  {
    element: '[data-tour="shell-account-menu"]',
    popover: {
      title: 'Sua conta e preferências',
      description:
        'Acesse configurações de segurança, alterne entre tema Claro, Escuro ou Sistema, consulte atalhos de teclado ou encerre sua sessão.',
      side: 'top',
      align: 'start',
    },
  },
]);

/**
 * Mapa de tutoriais por tela do Matiz.
 * Passos cujo seletor não exista ou esteja oculto (ex.: permissão, flag ou viewport mobile)
 * são ignorados automaticamente em `resolveVisibleTourSteps`.
 */
export const TOURS = Object.freeze({
  dashboard: {
    id: 'dashboard',
    title: 'Visão geral do Matiz',
    steps: [
      {
        popover: {
          title: 'Bem-vindo ao Matiz',
          description:
            'Este guia rápido mostra onde encontrar seus módulos, atalhos e preferências. Você pode reabrir o tutorial de qualquer tela sempre que precisar.',
        },
      },
      ...SHELL_STEPS,
      {
        element: '[data-tour="dashboard-modules"]',
        popover: {
          title: 'Ações rápidas',
          description:
            'Os atalhos para o que você mais faz no dia a dia, como cadastrar um lead. Logo abaixo ficam os quadros recentes e todos os quadros que você pode abrir.',
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },

  'kanban-gallery': {
    id: 'kanban-gallery',
    title: 'Galeria de quadros Kanban',
    steps: [
      {
        popover: {
          title: 'Seus quadros e pipelines',
          description:
            'Nesta tela você visualiza todos os quadros Kanban e pipelines comerciais liberados para a sua equipe.',
        },
      },
      {
        element: '[data-tour="kanban-gallery-search"]',
        popover: {
          title: 'Buscar e atualizar quadros',
          description:
            'Filtre quadros pelo nome ou clique em Atualizar para sincronizar novas liberações de acesso.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="kanban-gallery-grid"]',
        popover: {
          title: 'Abrir um quadro',
          description:
            'Clique em qualquer cartão para entrar no quadro. Quadros nativos organizam tarefas da equipe; pipelines comerciais acompanham oportunidades do CRM.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="kanban-gallery-manage"]',
        popover: {
          title: 'Criar um quadro',
          description:
            'Crie um quadro a partir de um modelo de colunas. Para editar quadros e escolher quem acessa como editor ou leitor, use Gerenciar quadros no menu lateral.',
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },

  'kanban-board': {
    id: 'kanban-board',
    title: 'Quadro Kanban',
    steps: [
      {
        popover: {
          title: 'Operação do quadro Kanban',
          description:
            'Organize tarefas por etapa com atualização em tempo real. Veja os principais recursos disponíveis nesta tela.',
        },
      },
      {
        element: '[data-tour="kanban-board-actions"]',
        popover: {
          title: 'Ferramentas do quadro',
          description:
            'Crie cards a partir de modelos, abra o relatório de métricas ou crie colunas. Em “Mais” ficam os cards arquivados e os avisos por e-mail.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="kanban-board-filters"]',
        popover: {
          title: 'Busca, filtros rápidos e salvos',
          description:
            'Filtre por texto, prioridade, responsável ou prazo. Você também pode salvar combinações pessoais de filtros neste navegador.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="kanban-board-bulk"]',
        popover: {
          title: 'Ações em lote',
          description:
            'Ative a seleção múltipla para mover, atribuir responsável, adicionar etiquetas ou arquivar até 100 cards de uma só vez.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="kanban-board-columns"]',
        popover: {
          title: 'Colunas e cards',
          description:
            'Arraste cards entre colunas (ou use os controles do próprio card), clique em um card para abrir detalhes, checklist, comentários e anexos, ou adicione novos cards na base da coluna.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'kanban-manage': {
    id: 'kanban-manage',
    title: 'Gerenciar quadros',
    steps: [
      {
        popover: {
          title: 'Administração de quadros',
          description:
            'Crie quadros nativos, escolha modelos prontos de etapas e controle exatamente quem participa de cada quadro.',
        },
      },
      {
        element: '[data-tour="kanban-manage-new"]',
        popover: {
          title: 'Criar novo quadro',
          description:
            'Defina nome, tipo, layout inicial de colunas e participantes. Você entra automaticamente como editor do quadro que criar.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="kanban-manage-list"]',
        popover: {
          title: 'Gerenciar quadros existentes',
          description:
            'Abra o quadro diretamente, edite permissões de cada participante (editor ou leitor) ou exclua quadros que não serão mais usados.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-leads': {
    id: 'crm-leads',
    title: 'Central de Leads do CRM',
    steps: [
      {
        popover: {
          title: 'Gestão de Leads',
          description:
            'Visualize, filtre, segmente e edite sua base comercial sem sair da lista. Vamos passar pelos controles principais.',
        },
      },
      {
        element: '[data-tour="crm-leads-actions"]',
        popover: {
          title: 'Criar e exportar leads',
          description:
            'Cadastre um novo lead manualmente ou exporte a base respeitando os filtros e colunas ativos na tela.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="crm-leads-status-tabs"]',
        popover: {
          title: 'Situação dos leads',
          description:
            'Alterne entre leads Ativos, Arquivados e Lixeira para consultar registros antigos ou restaurar itens.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-leads-toolbar"]',
        popover: {
          title: 'Busca, filtros, visões e colunas',
          description:
            'Pesquise por texto (atalho "/"), monte filtros combinados por campo, salve visões recorrentes e escolha quais colunas aparecem na tabela.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-leads-content"]',
        popover: {
          title: 'Lista e ficha lateral',
          description:
            'Clique em qualquer lead para abrir a ficha lateral com dados, oportunidades, atividades e histórico. Marque várias linhas para editar em massa ou mesclar duplicados.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-pipeline': {
    id: 'crm-pipeline',
    title: 'Pipeline comercial',
    steps: [
      {
        popover: {
          title: 'Quadro do Pipeline comercial',
          description:
            'Acompanhe cada oportunidade por etapa do funil. Alterações feitas aqui atualizam o CRM em tempo real.',
        },
      },
      {
        element: '[data-tour="crm-pipeline-actions"]',
        popover: {
          title: 'Atualizar e editar estrutura',
          description:
            'Recarregue os dados do funil ou, se for gestor, abra as configurações do pipeline para ajustar colunas, probabilidades e regras.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="crm-pipeline-filters"]',
        popover: {
          title: 'Filtros, visões e ordenação',
          description:
            'Use a mesma busca e visões salvas da lista de leads e ordene os cards dentro de cada coluna por valor, atualização ou outro campo.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-pipeline-board"]',
        popover: {
          title: 'Movimentação entre etapas',
          description:
            'Arraste os cards ou use “Mover para…”. Se a etapa exigir campos obrigatórios, um formulário rápido aparece automaticamente. Clique no card para abrir a ficha do lead.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-triagem-emails': {
    id: 'crm-triagem-emails',
    title: 'Triagem de e-mails',
    steps: [
      {
        popover: {
          title: 'E-mails sem lead',
          description:
            'Aqui ficam os e-mails que chegaram no endereço da empresa e não foram ligados a um lead sozinhos.',
        },
      },
      {
        element: '[data-tour="crm-triagem-lista"]',
        popover: {
          title: 'Ligar ou descartar',
          description:
            'Ligue o e-mail ao lead certo para ele aparecer na ficha, ou descarte. O que ficar parado é apagado em 30 dias.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-forecast': {
    id: 'crm-forecast',
    title: 'Forecast comercial',
    steps: [
      {
        popover: {
          title: 'Previsão e Assertividade',
          description:
            'Acompanhe a receita esperada por mês, identifique gargalos fora do prazo e avalie a precisão histórica da previsão.',
        },
      },
      {
        element: '[data-tour="crm-forecast-tabs"]',
        popover: {
          title: 'Previsão e Assertividade',
          description:
            'Na aba Previsão você acompanha o realizado, o ponderado e o melhor caso. Na aba Assertividade (gestão), compara o previsto no início do mês com o que realmente fechou.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-forecast-filters"]',
        popover: {
          title: 'Recorte do período e filtros',
          description:
            'Ajuste o intervalo de meses, filtre por pipeline ou responsável e escolha como agrupar o detalhamento abaixo.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-forecast-chart"]',
        popover: {
          title: 'Gráfico interativo',
          description:
            'Clique em qualquer mês do gráfico para abrir logo abaixo a lista exata de oportunidades que compõem aquele número.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-forecast-blocks"]',
        popover: {
          title: 'Alertas fora da previsão mensal',
          description:
            'Clique em blocos como oportunidades sem data, vencidas ou em atraso para inspecionar e atualizar datas previstas em lote.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-import': {
    id: 'crm-import',
    title: 'Importação de leads',
    steps: [
      {
        popover: {
          title: 'Importar leads por planilha',
          description:
            'Traga contatos em lote de um arquivo .xlsx com validação prévia. Nenhum registro é gravado antes da sua confirmação.',
        },
      },
      {
        element: '[data-tour="crm-import-steps"]',
        popover: {
          title: 'Fluxo em 4 etapas',
          description:
            '1. Envie o arquivo · 2. Relacione colunas aos campos do CRM · 3. Revise avisos e duplicidades · 4. Acompanhe o processamento em segundo plano.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-import-stage"]',
        popover: {
          title: 'Área da etapa atual',
          description:
            'Siga as orientações deste painel. Depois de confirmar, você pode até recarregar a página sem perder o acompanhamento do lote.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'crm-settings': {
    id: 'crm-settings',
    title: 'Configurações do CRM',
    steps: [
      {
        popover: {
          title: 'Personalização do CRM',
          description:
            'Configure a estrutura de campos, pipelines, automações, governança e formulários públicos da sua empresa.',
        },
      },
      {
        element: '[data-tour="crm-settings-nav"]',
        popover: {
          title: 'Categorias de configuração',
          description:
            'As seções são organizadas por tema: Estrutura, Pipeline e automação, Governança e dados e Captação. Cada usuário vê apenas o que tem permissão para editar.',
          side: 'right',
          align: 'start',
        },
      },
      {
        element: '[data-tour="crm-settings-content"]',
        popover: {
          title: 'Painel da seção ativa',
          description:
            'Edite os parâmetros da área escolhida ao lado. Alterações estruturais refletem imediatamente na ficha de leads, filtros e quadros.',
          side: 'left',
          align: 'start',
        },
      },
    ],
  },

  alertas: {
    id: 'alertas',
    title: 'Alertas da equipe',
    steps: [
      {
        popover: {
          title: 'Alertas para a sua equipe',
          description:
            'Escolha o que deve avisar a equipe e por onde: no sino, por e-mail na hora ou no resumo diário.',
        },
      },
      {
        element: '[data-tour="alertas-assistente"]',
        popover: {
          title: 'Peça em português',
          description:
            'Descreva o aviso que você quer. O assistente mostra a prévia e só salva quando você confirmar.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="alertas-lista"]',
        popover: {
          title: 'Seus alertas',
          description:
            'Ligue, desligue ou edite cada alerta. Os padrões não podem ser excluídos, só desligados.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  roteiro: {
    id: 'roteiro',
    title: 'Configurar com o assistente',
    steps: [
      {
        popover: {
          title: 'Configuração guiada',
          description:
            'Responda um passo por vez. Dá para pular, sair e voltar quando quiser, sem travar o sistema.',
        },
      },
      {
        element: '[data-tour="roteiro-passos"]',
        popover: {
          title: 'Os passos',
          description: 'Veja o que já está pronto, o que foi pulado e abra o passo que preferir.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="roteiro-passo"]',
        popover: {
          title: 'O passo de agora',
          description:
            'Confirme uma sugestão ou configure do seu jeito. Nada é salvo sem você confirmar.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="roteiro-pendencias"]',
        popover: {
          title: 'O que falta nas telas',
          description: 'Itens que você conclui na tela de cada um. O botão leva direto a ela.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  assinaturas: {
    id: 'assinaturas',
    title: 'Assinaturas',
    steps: [
      {
        popover: {
          title: 'Quem assina',
          description:
            'Cada assinatura tem um plano, um ciclo e, se quiser, add-ons e cupom. Como cada cliente é cobrado, pelo Asaas ou à mão, fica na ficha dele.',
        },
      },
      {
        element: '[data-tour="assinaturas-filtros"]',
        popover: {
          title: 'Encontre uma assinatura',
          description:
            'Busque pelo cliente ou filtre por situação e plano. Dois botões mostram só as inadimplentes ou as suspensas.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="assinaturas-lista"]',
        popover: {
          title: 'A lista',
          description: 'Clique no cliente para ver as cobranças, o histórico e as ações.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  'assinatura-nova': {
    id: 'assinatura-nova',
    title: 'Nova assinatura',
    steps: [
      {
        popover: {
          title: 'Contratar um plano',
          description:
            'Escolha o cliente, o plano, o ciclo e os extras. Antes de confirmar, você vê quanto vai ser cobrado.',
        },
      },
      {
        element: '[data-tour="assinatura-formulario"]',
        popover: {
          title: 'O que vai ser assinado',
          description:
            'O teste grátis do plano entra no lugar da avaliação da empresa. Nada é gravado até você confirmar a prévia.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  assinatura: {
    id: 'assinatura',
    title: 'Detalhe da assinatura',
    steps: [
      {
        popover: {
          title: 'Uma assinatura',
          description: 'Plano, próxima cobrança, histórico e tudo o que está agendado.',
        },
      },
      {
        element: '[data-tour="assinatura-acoes"]',
        popover: {
          title: 'Ações',
          description:
            'Troque o plano, aplique um cupom, pause ou cancele. O que fica agendado pode ser desfeito.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="assinatura-resumo"]',
        popover: {
          title: 'Plano e próxima cobrança',
          description: 'A próxima cobrança mostra cada linha da conta.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="assinatura-abas"]',
        popover: {
          title: 'Cobranças e histórico',
          description:
            'Veja o que já foi gerado e quem fez cada mudança. Na cobrança, copie o link do Asaas ou registre o pagamento feito por fora; em "Mais ações", dê desconto, adie, reembolse ou desfaça.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  'assinaturas-regras': {
    id: 'assinaturas-regras',
    title: 'Regras das assinaturas',
    steps: [
      {
        popover: {
          title: 'As regras da cobrança',
          description:
            'Defina o que acontece quando uma cobrança atrasa, como o Asaas cobra, a nota fiscal de cada pagamento, e quando a troca de plano e o cancelamento valem. Uma regra nova só vale depois que você confirma a prévia.',
        },
      },
      {
        element: '[data-tour="assinaturas-regras"]',
        popover: {
          title: 'Ligada ou desligada',
          description:
            'Sem regra ativa, a régua de atraso e a nota fiscal ficam desligadas, e as outras seguem o padrão.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  'assinaturas-clientes': {
    id: 'assinaturas-clientes',
    title: 'Clientes das assinaturas',
    steps: [
      {
        popover: {
          title: 'Quem a Matiz cobra',
          description:
            'Cada empresa da plataforma vira cliente sozinha. Aqui você completa os dados fiscais.',
        },
      },
      {
        element: '[data-tour="assinaturas-filtros"]',
        popover: {
          title: 'Encontre quem falta',
          description: 'Busque pelo cliente ou filtre só os que têm dados pendentes.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="assinaturas-lista"]',
        popover: {
          title: 'A lista',
          description: 'Clique no nome para abrir a ficha fiscal.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  'assinaturas-cliente': {
    id: 'assinaturas-cliente',
    title: 'Ficha do cliente',
    steps: [
      {
        popover: {
          title: 'Dados para faturar',
          description: 'Os campos que faltam para faturar ficam marcados.',
        },
      },
      {
        element: '[data-tour="assinaturas-cobranca"]',
        popover: {
          title: 'Como ele é cobrado',
          description:
            'À mão, ou pelo Asaas: o cliente recebe o link por e-mail, e a baixa aparece sozinha. Dá para ligar o cartão automático e oferecer o Pix Automático.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="assinaturas-ficha"]',
        popover: {
          title: 'Ficha fiscal',
          description: 'Preencha o que tiver e salve: só o que mudou é enviado.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  'assinaturas-catalogo': {
    id: 'assinaturas-catalogo',
    title: 'Planos e add-ons',
    steps: [
      {
        popover: {
          title: 'O que a Matiz vende',
          description:
            'Planos têm limites e módulos; add-ons são cobrados à parte. Os limites são informativos e assinar não liga módulos.',
        },
      },
      {
        element: '[data-tour="assinaturas-lista"]',
        popover: {
          title: 'Preços e versões',
          description:
            'Mudar o preço ou uma condição cria uma versão. Quem já assina continua na versão que assinou.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  'assinaturas-migracao': {
    id: 'assinaturas-migracao',
    title: 'A migrar',
    steps: [
      {
        popover: {
          title: 'Quem paga por fora',
          description:
            'Passe um cliente por vez para assinatura. O mês já pago não é cobrado de novo. O sistema não avisa o cliente: combine com ele antes.',
        },
      },
      {
        element: '[data-tour="assinaturas-lista"]',
        popover: {
          title: 'Último pagamento e vencimento',
          description:
            'A data sugerida vem do último pagamento registrado. Sem ele, o responsável pela conta escolhe a data ao migrar.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  'assinaturas-notas': {
    id: 'assinaturas-notas',
    title: 'Notas fiscais',
    steps: [
      {
        popover: {
          title: 'A nota de cada pagamento',
          description:
            'Com a regra Nota fiscal ativa, cada pagamento gera uma nota de serviço pelo Asaas. A prefeitura pode demorar para responder.',
        },
      },
      {
        element: '[data-tour="assinaturas-filtros"]',
        popover: {
          title: 'Encontre uma nota',
          description: 'Filtre pela situação ou pelo cliente.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="assinaturas-lista"]',
        popover: {
          title: 'O que fazer com cada uma',
          description:
            'Veja o motivo quando ela não sai. O responsável pela conta tenta de novo, emite outra ou cancela.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  fatura: {
    id: 'fatura',
    title: 'Fatura',
    steps: [
      {
        popover: {
          title: 'A página da cobrança',
          description:
            'Mostra os itens, o total, as devoluções e a situação da nota fiscal. Ela não é uma nota fiscal.',
        },
      },
      {
        element: '[data-tour="fatura-imprimir"]',
        popover: {
          title: 'Imprimir ou guardar em PDF',
          description: 'Na impressão sai só a fatura. Para guardar, escolha salvar como PDF.',
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },

  'assinaturas-metricas': {
    id: 'assinaturas-metricas',
    title: 'Métricas das assinaturas',
    steps: [
      {
        popover: {
          title: 'Como vão as assinaturas',
          description:
            'Receita, clientes e inadimplência de até 12 meses, com o atual ainda em andamento. Só totais, sem nome de cliente.',
        },
      },
      {
        element: '[data-tour="assinaturas-metricas-numeros"]',
        popover: {
          title: 'Os números do mês',
          description:
            'Cada cartão explica a conta e mostra a diferença para o mês anterior. Um traço quer dizer que ainda não dá para calcular.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="assinaturas-metricas-receita"]',
        popover: {
          title: 'De onde veio a mudança',
          description: 'A tabela mostra o que entrou e o que saiu do MRR em cada mês.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="assinaturas-metricas-atraso"]',
        popover: {
          title: 'O que está atrasado hoje',
          description:
            'As cobranças vencidas, por dias de atraso. Mais abaixo está o que aconteceu com os vencimentos de cada mês.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'assinaturas-cupons': {
    id: 'assinaturas-cupons',
    title: 'Cupons',
    steps: [
      {
        popover: {
          title: 'Descontos',
          description: 'O código e o desconto não mudam depois de criados.',
        },
      },
      {
        element: '[data-tour="assinaturas-lista"]',
        popover: {
          title: 'Situação e validade',
          description:
            'Veja quais estão ativos, agendados, expirados ou esgotados. A validade e o limite podem ser alterados.',
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },

  equipe: {
    id: 'equipe',
    title: 'Equipe da empresa',
    steps: [
      {
        popover: {
          title: 'Quem usa o Matiz na sua empresa',
          description:
            'Convide pessoas, escolha o papel de cada uma e tire o acesso de quem saiu. Só o proprietário vê esta tela.',
        },
      },
      {
        element: '[data-tour="equipe-convidar"]',
        popover: {
          title: 'Convidar',
          description:
            'Convide até 20 pessoas por vez. Cada uma recebe um link por e-mail para criar a senha.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="equipe-filtros"]',
        popover: {
          title: 'Busca e situação',
          description: 'Procure pelo nome ou e-mail, ou veja só quem está em uma situação.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="equipe-lista"]',
        popover: {
          title: 'As pessoas',
          description:
            'As ações mudam com a situação: reenviar ou cancelar um convite, editar, desativar e reativar. Ao desativar, você escolhe quem assume o que está aberto.',
          side: 'top',
          align: 'center',
        },
      },
    ],
  },

  'account-settings': {
    id: 'account-settings',
    title: 'Preferências e segurança da conta',
    steps: [
      {
        popover: {
          title: 'Configurações da sua conta',
          description:
            'Confira seus dados, proteja seu login com verificação em duas etapas e personalize a aparência do Matiz neste dispositivo.',
        },
      },
      {
        element: '[data-tour="settings-account"]',
        popover: {
          title: 'Dados da conta',
          description:
            'Confira seu nome, e-mail de acesso e papel atribuído dentro da empresa atual.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="settings-mfa"]',
        popover: {
          title: 'Verificação em duas etapas',
          description:
            'Ative o código de 6 dígitos por e-mail para proteger seu acesso. Para desativar, sua senha será solicitada por segurança.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="settings-appearance"]',
        popover: {
          title: 'Tema da interface',
          description:
            'Escolha entre modo Claro, Escuro ou seguir automaticamente a configuração do sistema operacional.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-tenants': {
    id: 'admin-tenants',
    title: 'Administração de Tenants',
    steps: [
      {
        popover: {
          title: 'Painel Master da Plataforma',
          description:
            'Gerencie todas as empresas (tenants) provisionadas no Matiz, seus módulos contratados e status operacional.',
        },
      },
      {
        element: '[data-tour="admin-tenants-new"]',
        popover: {
          title: 'Provisionar novo tenant',
          description:
            'Crie uma nova empresa definindo nome, subdomínio, usuário dono inicial e módulos contratados.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="admin-tenants-filters"]',
        popover: {
          title: 'Buscar e filtrar empresas',
          description:
            'Encontre rapidamente um tenant por nome ou subdomínio e filtre por status (Ativos, Suspensos ou Cancelados).',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-tenants-table"]',
        popover: {
          title: 'Abrir detalhes do tenant',
          description:
            'Clique em qualquer linha da tabela para editar dados cadastrais, alterar status, ativar módulos e gerenciar feature flags.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-tenant-detail': {
    id: 'admin-tenant-detail',
    title: 'Detalhes do Tenant',
    steps: [
      {
        popover: {
          title: 'Gestão individual do tenant',
          description:
            'Cada bloco abaixo salva suas alterações de forma independente, mantendo o controle granular da empresa.',
        },
      },
      {
        element: '[data-tour="admin-tenant-identity"]',
        popover: {
          title: 'Identidade e status',
          description:
            'Atualize nome/identidade da conta e controle se o tenant está Ativo, Suspenso ou Cancelado.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-tenant-modules"]',
        popover: {
          title: 'Módulos e recursos (feature flags)',
          description:
            'Habilite ou desabilite módulos contratados e recursos específicos (como Forecast, Formulários, LGPD e Arquivo) para esta empresa.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-tenant-danger"]',
        popover: {
          title: 'Exclusão permanente',
          description:
            'A exclusão remove a conta e todos os dados associados e só vale para empresa cancelada: você digita o nome dela e o motivo.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-trial': {
    id: 'admin-trial',
    title: 'Padrão do trial',
    steps: [
      {
        popover: {
          title: 'Período de teste das empresas',
          description:
            'Defina quanto dura o trial e quando o DONO é avisado de que ele vai acabar.',
        },
      },
      {
        element: '[data-tour="admin-trial-padrao"]',
        popover: {
          title: 'Duração e aviso',
          description:
            'A duração vale só para empresas criadas depois da mudança. O aviso vale para todas as que estão em trial.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-trial-historico"]',
        popover: {
          title: 'Histórico',
          description: 'Veja quem mudou o padrão, quando e por quê.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-storage': {
    id: 'admin-storage',
    title: 'Armazenamento da plataforma',
    steps: [
      {
        popover: {
          title: 'Monitoramento de armazenamento',
          description:
            'Acompanhe o uso total de arquivos frente à cota da plataforma e identifique rapidamente quais empresas concentram maior volume.',
        },
      },
      {
        element: '[data-tour="admin-nav"]',
        popover: {
          title: 'Navegação da área master',
          description:
            'Alterne entre a gestão de Tenants, o monitoramento de Armazenamento e o Uso de IA a qualquer momento.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-storage-summary"]',
        popover: {
          title: 'Uso agregado e alertas de cota',
          description:
            'Veja o percentual ocupado, o volume total frente à cota da plataforma e avisos automáticos a partir de 80% e 100% de uso.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-storage-table"]',
        popover: {
          title: 'Consumo por empresa',
          description:
            'As empresas aparecem ordenadas do maior para o menor consumo. Clique em qualquer linha para abrir os detalhes do tenant.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'admin-ai-usage': {
    id: 'admin-ai-usage',
    title: 'Uso de IA da plataforma',
    steps: [
      {
        popover: {
          title: 'Controle de consumo e tetos de IA',
          description:
            'Acompanhe o gasto mensal de inteligência artificial de cada empresa e ajuste o teto em reais para controlar o bloqueio automático.',
        },
      },
      {
        element: '[data-tour="admin-nav"]',
        popover: {
          title: 'Navegação da área master',
          description:
            'Alterne entre Tenants, Armazenamento e Uso de IA sem sair do painel administrativo.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-ai-usage-filter"]',
        popover: {
          title: 'Competência mensal',
          description:
            'Selecione o mês desejado para consultar o consumo acumulado e o percentual em relação ao teto daquele período.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="admin-ai-usage-table"]',
        popover: {
          title: 'Consumo e edição de limite por empresa',
          description:
            'Veja o gasto, o limite configurado, o estado de permissão da IA e clique em “Definir limite” ou “Alterar limite” para ajustar o teto da empresa.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'atendimento-canais': {
    id: 'atendimento-canais',
    title: 'Canais do WhatsApp',
    steps: [
      {
        popover: {
          title: 'Canais do Atendimento',
          description:
            'Cadastre e gerencie os números do WhatsApp Business conectados à sua empresa e controle quando cada canal está ativo.',
        },
      },
      {
        element: '[data-tour="atendimento-canais-new"]',
        popover: {
          title: 'Cadastrar novo canal',
          description:
            'Informe nome, Phone Number ID, número de exibição, WABA ID e token de acesso da Meta para conectar um novo canal.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="atendimento-canais-table"]',
        popover: {
          title: 'Status e ações por canal',
          description:
            'Acompanhe o estado de cada canal (ativo, inativo ou erro), confira se há token configurado e ative, desative ou edite os dados quando precisar.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'atendimento-inbox': {
    id: 'atendimento-inbox',
    title: 'Caixa de entrada do Atendimento',
    steps: [
      {
        popover: {
          title: 'Conversas do WhatsApp',
          description:
            'Acompanhe as conversas chegando e sendo atendidas pela equipe. A lista atualiza sozinha, sem recarregar a tela.',
        },
      },
      {
        element: '[data-tour="atendimento-inbox-lista"]',
        popover: {
          title: 'Lista de conversas',
          description:
            'Filtre as conversas e clique em uma delas para abri-la ao lado. Role a lista para carregar as mais antigas.',
          side: 'right',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-inbox-conversa"]',
        popover: {
          title: 'Conversa aberta',
          description:
            'Leia as mensagens e acompanhe o atendimento. Responder e transferir ficam com o dono e o operador; o perfil MASTER acompanha somente leitura.',
          side: 'left',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-inbox-atalhos"]',
        popover: {
          title: 'Atalhos de teclado',
          description:
            'Veja os atalhos para navegar entre conversas com Ctrl+/ (⌘/ no Mac). O botão aparece em telas médias e grandes.',
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },

  'atendimento-templates': {
    id: 'atendimento-templates',
    title: 'Templates do WhatsApp',
    steps: [
      {
        popover: {
          title: 'Mensagens aprovadas pela Meta',
          description:
            'Templates são modelos que a Meta precisa aprovar. Use-os para falar com o cliente fora da janela de 24 horas do WhatsApp.',
        },
      },
      {
        element: '[data-tour="atendimento-templates-new"]',
        popover: {
          title: 'Criar template',
          description:
            'Informe canal, nome, categoria e texto, confira a prévia e envie para aprovação da Meta.',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="atendimento-templates-tabela"]',
        popover: {
          title: 'Status e ações',
          description:
            'Veja o status de cada template e o motivo informado pela Meta, quando houver. No menu da linha, envie para aprovação, edite ou exclua.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'atendimento-configuracoes': {
    id: 'atendimento-configuracoes',
    title: 'Configurações do atendimento',
    steps: [
      {
        popover: {
          title: 'Como o bot atende',
          description:
            'Ajuste o comportamento do bot de atendimento em seções separadas por tema. Cada seção mostra o que o seu perfil pode alterar.',
        },
      },
      {
        element: '[data-tour="atendimento-config-nav"]',
        popover: {
          title: 'Seções',
          description:
            'Bot, instruções, horário e campos coletados são do proprietário. Persona e simulador também ficam disponíveis para a gestão. Quem não tem permissão vê um aviso na seção.',
          side: 'right',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-config-conteudo"]',
        popover: {
          title: 'Painel da seção',
          description:
            'Edite os parâmetros da seção escolhida. Se houver alterações não salvas, o sistema pede confirmação antes de trocar de seção.',
          side: 'left',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-config-espera"]',
        popover: {
          title: 'Espera para juntar mensagens',
          description:
            'Defina quantos segundos o bot espera depois da última mensagem do cliente, para responder de uma vez só a quem escreve em partes.',
          side: 'top',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-config-promessas"]',
        popover: {
          title: 'Promessas proibidas',
          description:
            'Cadastre o que o bot não pode prometer e salve a lista. As regras padrão e os termos “Não prometa” das instruções aparecem só para consulta.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },

  'atendimento-uso-ia': {
    id: 'atendimento-uso-ia',
    title: 'Uso de IA no Atendimento',
    steps: [
      {
        popover: {
          title: 'Acompanhamento de uso de IA',
          description:
            'Consulte quanto a IA do atendimento consumiu no mês, compare com o limite configurado para a empresa e acompanhe o detalhamento por modelo.',
        },
      },
      {
        element: '[data-tour="atendimento-ia-filter"]',
        popover: {
          title: 'Escolher o mês',
          description:
            'Troque a competência para consultar meses anteriores ou acompanhar o gasto do mês atual.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-ia-summary"]',
        popover: {
          title: 'Resumo e barra de limite',
          description:
            'Veja o total gasto no período, o limite mensal definido e alertas automáticos quando o consumo atinge 80% ou 100%.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="atendimento-ia-models"]',
        popover: {
          title: 'Detalhamento por modelo',
          description:
            'Confira chamadas, tokens de entrada, saída e cache e o custo consolidado de cada modelo utilizado no mês.',
          side: 'top',
          align: 'start',
        },
      },
    ],
  },
});

/**
 * Resolve o tutorial correspondente à rota atual (`pathname` + `search`).
 *
 * @param {string} pathname
 * @param {string} [search]
 */
export function resolveTourForRoute(pathname = '', search = '') {
  const path = String(pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');

  if (path === '/dashboard') {
    return TOURS.dashboard;
  }

  if (path === '/kanban/quadros') {
    return TOURS['kanban-manage'];
  }

  if (path.startsWith('/kanban/pipeline/')) {
    return TOURS['crm-pipeline'];
  }

  if (path === '/kanban') {
    return params.get('quadro') ? TOURS['kanban-board'] : TOURS['kanban-gallery'];
  }

  if (path === '/crm/forecast' || path.startsWith('/crm/forecast/')) {
    return TOURS['crm-forecast'];
  }

  if (path === '/crm/emails/triagem') {
    return TOURS['crm-triagem-emails'];
  }

  if (path === '/crm/importar') {
    return TOURS['crm-import'];
  }

  if (path === '/crm/configuracoes' || path.startsWith('/crm/configuracoes/')) {
    return TOURS['crm-settings'];
  }

  if (path === '/crm' || path.startsWith('/crm/leads')) {
    return TOURS['crm-leads'];
  }

  if (path === '/atendimento/canais' || path === '/atendimento') {
    return TOURS['atendimento-canais'];
  }

  if (path === '/atendimento/uso-ia') {
    return TOURS['atendimento-uso-ia'];
  }

  if (path === '/atendimento/inbox' || path.startsWith('/atendimento/inbox/')) {
    return TOURS['atendimento-inbox'];
  }

  if (path === '/atendimento/templates') {
    return TOURS['atendimento-templates'];
  }

  if (path === '/atendimento/configuracoes' || path.startsWith('/atendimento/configuracoes/')) {
    return TOURS['atendimento-configuracoes'];
  }

  if (path === '/assinaturas' || path === '/assinaturas/assinaturas') {
    return TOURS.assinaturas;
  }

  if (path === '/assinaturas/assinaturas/nova') {
    return TOURS['assinatura-nova'];
  }

  if (/^\/assinaturas\/assinaturas\/[^/]+\/cobrancas\/[^/]+\/fatura$/.test(path)) {
    return TOURS.fatura;
  }

  if (path.startsWith('/assinaturas/assinaturas/')) {
    return TOURS.assinatura;
  }

  if (path === '/assinaturas/regras') {
    return TOURS['assinaturas-regras'];
  }

  if (path === '/assinaturas/clientes') {
    return TOURS['assinaturas-clientes'];
  }

  if (path.startsWith('/assinaturas/clientes/')) {
    return TOURS['assinaturas-cliente'];
  }

  if (path === '/assinaturas/planos' || path === '/assinaturas/addons') {
    return TOURS['assinaturas-catalogo'];
  }

  if (path === '/assinaturas/notas') {
    return TOURS['assinaturas-notas'];
  }

  if (path === '/assinaturas/metricas' || path === '/admin/metricas') {
    return TOURS['assinaturas-metricas'];
  }

  if (path === '/assinaturas/migracao') {
    return TOURS['assinaturas-migracao'];
  }

  if (path === '/assinaturas/cupons') {
    return TOURS['assinaturas-cupons'];
  }

  if (path === '/roteiro') {
    return TOURS.roteiro;
  }

  if (path === '/alertas') {
    return TOURS.alertas;
  }

  if (path.startsWith('/configuracoes/faturas/')) {
    return TOURS.fatura;
  }

  if (path === '/configuracoes/equipe') {
    return TOURS.equipe;
  }

  if (path === '/configuracoes') {
    return TOURS['account-settings'];
  }

  if (path === '/admin/trial') {
    return TOURS['admin-trial'];
  }

  if (path === '/admin/armazenamento') {
    return TOURS['admin-storage'];
  }

  if (path === '/admin/uso-ia') {
    return TOURS['admin-ai-usage'];
  }

  if (path.startsWith('/admin/tenants/') && path !== '/admin/tenants') {
    return TOURS['admin-tenant-detail'];
  }

  if (path === '/admin' || path === '/admin/tenants') {
    return TOURS['admin-tenants'];
  }

  return TOURS.dashboard;
}

/**
 * Verifica se um elemento do DOM está efetivamente visível para ser destacado pelo Driver.js.
 *
 * @param {Element | null | undefined} element
 * @param {Window | undefined} [win]
 */
export function isTourElementVisible(element, win = globalThis.window) {
  if (!element) {
    return false;
  }

  if (
    typeof element.closest === 'function' &&
    element.closest('[hidden], [inert], [aria-hidden="true"]')
  ) {
    return false;
  }

  if (win && typeof win.getComputedStyle === 'function') {
    const style = win.getComputedStyle(element);

    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
  }

  if (typeof element.getClientRects === 'function') {
    const rects = element.getClientRects();

    // Em navegadores reais, elementos ocultos por ancestral `display: none` têm 0 rects.
    if (rects.length === 0) {
      return false;
    }
  }

  return true;
}

/**
 * Filtra os passos do tutorial mantendo passos introdutórios (sem `element`) e apenas
 * passos cujos seletores estejam presentes e visíveis no DOM atual.
 *
 * @param {{ steps: Array<{ element?: string, popover: object }> } | null} tour
 * @param {Document | undefined} [doc]
 * @param {Window | undefined} [win]
 */
export function resolveVisibleTourSteps(tour, doc = globalThis.document, win = globalThis.window) {
  if (!tour?.steps?.length) {
    return [];
  }

  return tour.steps.filter((step) => {
    if (!step.element) {
      return true;
    }

    if (typeof step.element !== 'string' || !doc || typeof doc.querySelector !== 'function') {
      return false;
    }

    const match = doc.querySelector(step.element);

    return isTourElementVisible(match, win);
  });
}

/**
 * Monta a configuração padronizada do Driver.js em português, respeitando movimento reduzido.
 *
 * @param {Array<object>} steps
 * @param {{ reducedMotion?: boolean }} [options]
 */
export function createDriverOptions(steps, { reducedMotion = false } = {}) {
  return {
    steps,
    animate: !reducedMotion,
    smoothScroll: !reducedMotion,
    allowClose: true,
    allowKeyboardControl: true,
    overlayClickBehavior: 'close',
    overlayOpacity: 0.62,
    stagePadding: 8,
    stageRadius: 12,
    popoverClass: 'flow-tour-popover',
    popoverOffset: 12,
    showProgress: steps.length > 1,
    progressText: '{{current}} de {{total}}',
    nextBtnText: 'Próximo',
    prevBtnText: 'Anterior',
    doneBtnText: 'Concluir',
    closeBtnLabel: 'Fechar tutorial',
    skipMissingElement: true,
  };
}
