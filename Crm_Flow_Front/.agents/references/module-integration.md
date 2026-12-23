# Integração dos módulos do Flow CRM

Consulte este guia junto ao [Índice de Navegação](../INDEX.md) e à
[skill do frontend](../skills/flow-frontend/SKILL.md).
Os caminhos de código abaixo são relativos à raiz que contém `package.json`.
O código é a referência para contratos e funcionalidades disponíveis.

## Inicialização e sessão

- Recuperação de conta é compartilhada pelos logins tenant e master em
  `src/modules/auth/pages/password-recovery.jsx`: solicitação por
  `POST /auth/password/forgot` e redefinição por `POST /auth/password/reset`
  com `{ email, verificationCode, senha }`. O código é de uso único, expira em
  10 minutos e permite reenvio após 60 segundos. Após a redefinição, o frontend
  chama `/auth/login/password` com a nova senha e o escopo da área e encaminha
  a resposta ao fluxo de login existente, incluindo MFA quando ativo. Falha nessa
  autenticação preserva o sucesso da troca e oferece voltar ao login. O backend
  precisa da migration `0030_recuperacao_senha` antes de disponibilizar o fluxo.

- `src/main.jsx` cria um único `QueryClient` por `createQueryClient` e mantém
  `QueryClientProvider`, `BrowserRouter`, `AuthProvider` e `AdminAuthProvider`
  na raiz. Navegar entre áreas não deve desmontar as sessões.
- `src/hooks/create-auth-session.js` implementa sessões independentes para tenant
  e master. Access tokens vivem em memória; o tenant restaura a sessão pelo
  refresh cookie httpOnly. A sessão master usa um cookie próprio, também persistente.
- `src/hooks/useAuth.js` consulta `/me` para resolver o usuário, incluindo
  `modulosAtivos` e `featuresAtivas`. Preserve essa resolução após o login.
- `authApi` oferece `get`, `post`, `put`, `patch`, `delete`, `upload`, `download`
  e `refreshAccessToken`. HTTP e Kanban em tempo real aguardam a mesma renovação
  em andamento; uma resposta 401 permite uma única retentativa HTTP.
- `src/services/api.js` preserva cookies nas requisições. Upload usa `FormData`
  sem fixar o boundary; download devolve `{ blob, filename }`. Erros binários e
  JSON continuam normalizados por `ApiError`.
- Os fluxos de login tenant e master renderizam um único desafio MFA por vez.
  Configuração de MFA da conta fica em `src/modules/configuracoes`.

A restauração usa `src/services/session.js`: `GET /auth/session` para tenant e
`GET /auth/session?scope=admin` para administração. Sem cookie válido, a resposta
é `200` com `{ accessToken: null, user: null }`, encerrando o carregamento sem
chamar refresh. Com sessão, devolve `{ accessToken, user }` com MFA, módulos e
flags. O prefixo `/auth` recebe cookies legados e migra o path automaticamente.
`/me` continua autenticada; `/auth/refresh` renova tokens após um 401 em operações
protegidas. Preserve `scope`, o bloqueio inicial das rotas e a invalidação de
respostas pendentes no logout.
Login, ativação, MFA e logout enviam o escopo da área (`tenant` ou `admin`).
Um MASTER com tenant pode usar o CRM: `/me` deve preservar os módulos e flags
do tenant para qualquer papel. Apenas usuários sem tenant recebem listas vazias.

## Rotas, navegação e permissões

- `src/routes/(app)/app.routes.jsx` reúne Dashboard, CRM, Kanban, Atendimento
  (`/atendimento`, `/atendimento/inbox`, `/atendimento/canais`, `/atendimento/uso-ia`) e configurações
  da conta. As rotas de administração ficam em `src/routes/(admin)`.
- `/crm` mantém `LeadsPage` montada enquanto `/crm/leads/:leadId` abre o
  `LeadSheet` por cima. Use `src/modules/crm/rotas.js` para caminhos, criação e
  retorno de foco. Preserve busca, filtros e paginação na URL.
- `/crm/importar` mantém seu portão de gestão. `/crm/configuracoes/:secao?`
  resolve a primeira subseção visível; `/crm/campos` mantém o redirecionamento
  para compatibilidade com links antigos.
- `/kanban` usa `KanbanLayout` e `KanbanRealtimeProvider`. A galeria abre um
  quadro por `?quadro=<id>`; `/kanban/quadros` acessa a gestão para DONO/MASTER.
- `src/lib/modules-registry.js` define os destinos. `modulosVisiveis` filtra
  módulos e páginas; o shell compartilha o resultado entre a `AppSidebar` e a paleta,
  incluindo o menu para telas pequenas. Preserve `ativoEm` nos detalhes.
- `src/lib/acesso.js` centraliza papel, contratação e feature flags. Sem
  `modulosAtivos`, o filtro de contratação é permissivo; uma flag ausente fica
  desligada. Não acrescente `moduleKey` sem conferir o contrato do módulo.
- `RequireRole` protege a apresentação das rotas aplicáveis. O backend autoriza
  as operações. Erros `MODULE_NOT_ENABLED` e `FEATURE_NOT_ENABLED` mantêm o
  tratamento por `isAccessError` e pelo estado `AcessoIndisponivel`.
- Link de WhatsApp com origem (S2-E05, CAN-06): em `/atendimento/canais`, a ação "Gerar link de
  WhatsApp" monta `https://wa.me/<número>?text=<mensagem> [origem:<código>]` só no front
  (`lib/link-whatsapp.js`); o back tira o marcador do texto e grava a origem na pessoa e na
  oportunidade (CAN-07: anúncio vira origem `anuncio`). Formato do código e rótulos:
  `src/lib/origem-whatsapp.js`, igual ao do back.
- Fila por número (S3-C06): a tabela de canais grava `PUT /atendimento/canais/:id/fila` (só DONO,
  com `atendimento.inbox`) e mostra o estado do bot por canal (DONO com `atendimento.ia`); o inbox
  filtra por `?fila=`, que acompanha `linkDaConversa`/`caminhoDaLista`; o `aviso`
  `acima_do_limite` de atribuir e decidir rascunho vira toast (`textoDoAvisoDeLimite`).
- Prazo de primeira resposta (S3-C04, S3-C05): configuração em Equipes e filas
  (`GET`/`PUT /atendimento/sla`, só DONO grava); cada conversa do inbox traz
  `sla: { desde, pertoEm, prazoEm } | null` e o selo é calculado no relógio da tela (`lib/sla.js`);
  o histórico ganha o evento `reencaminhamento`.
- Simulador (`/atendimento/configuracoes/simulador`, DONO/MASTER com `atendimento.ia`):
  `POST /atendimento/simulador` não guarda a conversa, então cada rodada envia o histórico
  (até 20 mensagens) e, com o módulo CRM e `crm.catalogo`, os itens ativos do catálogo. A
  resposta não traz custo: a tela mostra o total do mês de `/atendimento/uso-ia`, relido a cada
  rodada. 429 usa o `Retry-After` inteiro (o limite diário pede horas).
- Catálogo (`/atendimento/configuracoes/catalogo`, S2-AJ02): o dado é do CRM (`/crm/catalogo/itens`,
  flag `crm.catalogo`, DONO e MASTER escrevem, todos leem), mas a tela é do Atendimento porque o
  bot cita preço, composição e prazo dali. A tela fica em `modules/atendimento` e não importa nada
  de `modules/crm`; a tela antiga do CRM (`config-catalogo/`) continua nas rotas `/crm/catalogo`.
  Contrato e erros em `api-contracts.md`.
- Rotinas do bot (`/atendimento/configuracoes/rotinas`, S2-A02, só DONO com `atendimento.ia`):
  lista + assistente de 4 passos (nome e quando usar; passo a passo com "Opções avançadas"
  recolhidas; ferramentas; revisar com a prévia de `POST .../rotinas/previa`). Regras puras em
  `lib/rotinas.js` (validação por passo com `limites` vindos da lista, corpo, ordem, autonomia
  efetiva = menor entre a da rotina e a do dono, `lerErroDaRotina` para `fields` e `409`
  `details.codigo`) e textos em `lib/rotinas-textos.js` (nunca `sombra`/`autonomo` na tela). Ativar
  e desativar não confirmam: `AvisoComDesfazer` oferece "Desfazer" por 8 s; só apagar usa
  `ConfirmationDialog`. Rotina nova nasce desativada; PUT leva `versao` (409 `versao_desatualizada`).
  O catálogo vem de `GET /atendimento/configuracao/ferramentas` e pode estar vazio.
- Exemplos prontos e botões nas rotinas (S2-A11/S2-A12): os textos dos exemplos ("Recomendar
  produto", "Responder objeções") moram no back (`GET .../rotinas/modelos`, hook
  `useModelosDeRotina`); "Usar este exemplo" só preenche o formulário (`valoresDoModelo`, nunca
  grava nem ativa) e o assistente ganha um passo extra (`IntroDoExemplo`) com o que o exemplo faz e
  o que ajustar. No passo a passo, o bloco opcional "Botões ou lista" (`BlocoBotoesOuLista`, prévia
  `PreviaWhatsApp`, também na revisão) edita até 5 mensagens com os limites da Meta (botões: 3 de
  20; lista: 10 itens, título 24, descrição 72; corpo 1024; `limites.interativas` do back). Regras
  puras e validação que ensina em `lib/interativas.js`, textos em `lib/interativas-textos.js`; o
  corpo sempre leva `interativas` (`[]` limpa) e o erro `interativas.N...` do back cai no bloco.
- Autonomia do bot (`/atendimento/configuracoes/autonomia`, S2-A08/S2-A10, `atendimento.ia`; DONO
  edita, MASTER só lê): usa a MESMA query key `ferramentasDoBot()` das rotinas (mesma URL),
  então as duas telas dividem o cache. Cada ação tem um grupo de rádio (`Faz sozinho` / `Pede minha
aprovação` / `Nunca faz`); `autonomiaMaxima = 'sombra'` desabilita "Faz sozinho" com o motivo e
  `bloqueio = 'sem_teto_de_desconto'` deixa só "Nunca faz". Nível e modo observação gravam
  otimista (volta só aquela ação se o back recusar, mensagem do back no `StatusToast`); o teto de
  desconto é formulário com `onSujoChange`. Regras em `lib/autonomia.js`, textos em
  `lib/autonomia-textos.js`, contrato em `api/autonomia.api.js` (`PUT .../ferramentas/:nome`,
  `.../observacao`, `.../teto-desconto`, `GET .../ferramentas/historico`). O OPERADOR nem chega à
  rota; a nota "Só o proprietário..." é defesa em profundidade.
- Políticas do bot (`/atendimento/configuracoes/politicas`, S2-AJ05, `atendimento.ia`; só DONO lê e
  grava, o MASTER vê a nota): duas políticas numa só chave do back. Fechamento de turno (Switch) e
  regra geográfica (Switch, Switch de convite presencial e lista de cidades com `PoliticasCidades`).
  A cidade é validada na tela (2 a 60 letras, até 4 palavras, sem repetir) e o back valida de novo. A
  prévia é o texto exato que o modelo recebe: `lib/politicas.js` espelha `bot/politicas/prompt.js`
  do back para o que ainda não foi salvo, e depois de salvar mostra a `previa` que o GET devolve.
  Gravação é formulário com `onSujoChange` (a lista inteira vai no `PUT`); erro do back em
  `valor.*` cai no campo. Regras em `lib/politicas.js`, textos em `lib/politicas-textos.js`,
  contrato em `api/politicas.api.js` (`GET` e `PUT .../configuracao/politicas`). Query key
  `atendimentoKeys.politicasDoBot()`.
- Testes do bot (`/atendimento/configuracoes/testes`, S2-A16, `atendimento.ia`; só DONO usa, o MASTER
  vê a nota): casos com resposta esperada (conversa de até 20 mensagens, o que a resposta deve e não
  pode conter, ferramentas que o bot deve ou não sugerir, passar para a equipe), até 100 por empresa.
  O caso é salvo por vez (`FormularioDoCaso` no lugar da lista, `versao` na edição). "Rodar todos os
  casos" mostra primeiro o aviso de custo (`GET .../estimativa`, `ConfirmationDialog`) e só então
  `POST .../execucoes` com `confirmaCusto: true`; a execução roda em segundo plano no back e a
  consulta `GET .../testes-do-bot` repete a cada 2 s enquanto `emAndamento`. O resultado mostra por
  caso aprovado ou reprovado (reprovados primeiro, abertos) com o motivo e o esperado x obtido.
  "Publicar" roda os casos (`tipo: 'publicacao'`), e `PublicarBot` decide por `decisaoDePublicar`:
  tudo aprovado confirma direto (observação opcional); com reprovado (de ouro ou do dono) a
  publicação fica bloqueada de vez (S2-AJ11, 409 `CASOS_REPROVADOS`): `CasosQueBloqueiam` lista os
  casos, o motivo e como corrigir, e não há "publicar mesmo assim". Ligar o bot (Seção Bot e
  configuração guiada) também é barrado no back com bloqueio na conferência ou caso de ouro
  reprovado (409 `BOT_NAO_PODE_LIGAR`, lido por `recusaDeLigar`); desligar sempre passa. Execução
  com mais de 30 minutos ou desatualizada pede rodar de novo (409 `EXECUCAO_DESATUALIZADA`). Hoje a publicação é o
  marco auditado do que foi testado: o bot ainda usa a configuração salva nas outras seções (a versão
  publicada separada do rascunho é do back, pendente). Regras puras em `lib/testes-do-bot.js`
  (`node --test`), textos em `lib/testes-do-bot-textos.js`, contrato em `api/testes-do-bot.api.js`,
  hooks em `hooks/use-testes-do-bot.js`, query keys `atendimentoKeys.testesDoBot*()`.
- O que mais conta (`/atendimento/configuracoes/pontuacao`, S2-E06, `atendimento.ia`): pesos e faixas
  da Pontuação da conversa. DONO e OPERADOR leem a regra, só o DONO edita; o portão de papel da página
  de Configurações (`PAPEIS_CANAIS` = DONO e MASTER, em `modules-registry.js` e `app.routes.jsx`) ainda
  não admite o OPERADOR, então ele não chega à tela (o componente já trata `somenteLeitura`). A lista
  de Negócios lê a mesma regra (`usePontuacaoConfig`) para as faixas do filtro e para esconder a coluna
  quando a pontuação está desligada; 403 deixa só "todas". Detalhes em `api-contracts.md`.
- Casos de ouro e 👍/👎 (S2-AJ11, S2-A17; mesma seção de testes e o Simulador, só DONO): a seção
  lista os casos de ouro pré-cadastrados (`GET .../casos-de-ouro`) com o selo "Ouro", sem editar nem
  apagar; o interruptor liga e desliga um para a empresa, e desligar abre `ConfirmationDialog`
  (`PUT .../casos-de-ouro/:id/ativo` com `confirmaDesligar: true`). Cada resposta do bot (Simulador e
  resultado dos casos) tem 👍/👎 (`AvaliacaoDaResposta`, `POST .../avaliacoes`, comentário de até 200
  caracteres); a seção mostra o resumo (`GET .../avaliacoes`). "Criar caso de teste com esta resposta"
  abre o `FormularioDoCaso` preenchido com `rascunhoInicial` (não salva); do Simulador o rascunho vai
  como `state` da rota para a seção (`useLocation`). Regras puras em `lib/testes-do-bot.js`
  (`sanearComentarioDaAvaliacao`, `corpoDaAvaliacao`, `historicoDaConversa`, `rascunhoDaRespostaRuim`,
  `rascunhoDoCasoComRespostaRuim`). Teste da tela em `e2e/testes-do-bot-ouro-avaliacoes.spec.js`.
- Conferência da configuração ao publicar (S2-AJ10; mesma seção de testes, só DONO): "Publicar" e
  "Verificar agora" abrem antes de tudo o painel `ConferenciaDaConfiguracao` (`GET .../conferencia`,
  sempre fresco: `staleTime: 0`), com as contradições entre autonomia, rotinas, etapas do funil e
  políticas. Cada item mostra a gravidade em texto (`Bloqueia`/`Aviso`), o que, por quê, como corrigir
  e o link "Ir para" a subseção do item (`destinoDoItem`: `onde.tela` → `rotinas`, `autonomia`,
  `etapas`, `politicas`; tela desconhecida cai nas Rotinas). Bloqueio desliga "Continuar para os
  casos" (nem "li os avisos" libera); aviso só libera com a caixa "Li os avisos" (`podeContinuar`),
  e o corpo de `POST .../publicacoes` leva `confirmarAvisos` (`confirmouAvisos`). O back recalcula a
  conferência ao publicar e recusa com 409 `CONFERENCIA_BLOQUEIA` ou `AVISOS_NAO_CONFIRMADOS`
  (`mensagemDoErroDosTestes`); `POST .../execucoes` `tipo: 'publicacao'` também recusa com bloqueio,
  antes de gastar IA. "Verificar agora" é avulso (sem continuar nem caixa). O histórico de publicações
  mostra "avisos lidos e confirmados". Regras puras em `lib/conferencia-da-configuracao.js`
  (`node --test`), contrato em `api/testes-do-bot.api.js` (`obterConferenciaDaConfiguracao`), hook
  `useConferenciaDaConfiguracao`, query key `atendimentoKeys.conferenciaDaConfiguracao()`. Teste da
  tela em `e2e/conferencia-da-configuracao.spec.js`.
- Etapas do funil (`/atendimento/configuracoes/etapas`, S2-A09, `atendimento.ia`; DONO edita, MASTER
  só lê): por etapa de cada funil, `Parar o bot ao entrar` (Switch) e `Rotina preferida` (seletor
  das rotinas ativas que o próprio GET devolve; "Nenhuma" = `null`). É formulário com `onSujoChange`:
  `PUT .../gatilhos-de-etapa` substitui a lista inteira (só etapas com parar ou rotina) e leva
  `versaoAtual` = `versao` lida; 409 mostra o conflito com "Recarregar" (remonta o formulário),
  `error.fields` `etapas.<i>.*` vai para a linha (`pipelineId:etapa`). `rotinaIndisponivel` mostra
  "Nenhuma" e avisa; resíduo (`ignorados`, rotina indisponível) mantém Salvar ativo para limpar.
  Regras em `lib/gatilhos-de-etapa.js`, textos em `lib/gatilhos-de-etapa-textos.js`, contrato em
  `api/gatilhos-de-etapa.api.js`. No inbox, o transbordo com gatilho `etapa` / motivo
  `etapa_parar_bot` (`termo` = nome da etapa) tem rótulo em `inbox-textos.js` e `resumo-textos.js`.
- Quem responde × etapa do funil (S2-AJ04): são campos separados. `GET .../conversas/:id/bot`
  traz `bot.quemResponde: { responde: 'bot'|'humano'|'ninguem', motivo, regraAplicada, observa }`
  (aditivo; `bot.motivo` antigo igual). A faixa "Bot nesta conversa" (`bot-da-conversa.jsx`) mostra
  uma linha `data-quem-responde` com `textoDeQuemResponde` (`inbox/lib/bot-na-conversa.js`; textos
  por `regraAplicada` em `bot-na-conversa-textos.js`, regra desconhecida usa o `motivo` do back,
  back sem o campo não mostra a linha). A etapa do negócio continua só no painel do negócio e no
  quadro; não a deduza do estado do bot. A ordem de precedência vive no back (`quemResponde`).
- Visão do bot (`/atendimento/configuracoes/visao`, S2-A14, DONO): resumo de rotinas e ações sem
  duplicar telas. Os botões levam às telas existentes e abrem direto: `rotinas?editar=<id>`,
  `?nova=1` e `?exemplos=1` (lidos por `SecaoRotinas` via `useSearchParams`, sem efeito de estado),
  Base de conhecimento e Etiquetas. O nível de cada ação muda num seletor (mesma mutação otimista
  da Autonomia). Regras em `lib/visao-do-bot.js`. No assistente de rotina, "Ver prévia do que o bot
  recebe" mostra a mesma prévia do passo 4 (`PassoRevisao compacta`) em qualquer passo, avisando
  quando o texto mudou depois dela.
- Exemplos por segmento (S2-A13): o back manda `segmento` em cada modelo; o filtro da tela é
  `lib/exemplos.js` (`filtrarExemplos`, `segmentosComExemplo`), e `Usar este exemplo` só preenche.
- Rejeitar com motivo e taxa (S2-A15): `inbox/components/painel-de-sugestoes.jsx` (acima do campo
  de resposta; DONO e OPERADOR decidem, MASTER lê) com `rejeitar-com-motivo.jsx` (lista fechada em
  grupo de rádio + texto de até 200 caracteres, Escape cancela). API em `inbox/api/sugestoes.api.js`,
  regras e textos em `lib/aprovacoes.js` / `aprovacoes-textos.js` (a lista de motivos espelha o back).
  Na Autonomia, `taxa-de-aprovacao.jsx` lê `GET .../ferramentas/metricas` (30 dias) e mostra
  "aprovadas sem edição / sugeridas", rejeitadas, motivo mais comum e uma leitura; falha ao carregar
  não derruba a tela.

## Dados e funcionalidades do CRM

- Reutilize `src/modules/crm/api`, os hooks existentes e `crmKeys` em
  `src/modules/crm/query-keys.js`. Invalide os prefixos adequados após mutações;
  atividades e histórico têm chaves próprias, fora do prefixo do detalhe do lead.
- O catálogo de campos vem da API. Preserve opções e rótulos dinâmicos,
  permissões por campo, layout efetivo e validação das regras de campo.
- Configurações incluem layout, campos, listas, pipelines, regras, permissões, assistente,
  duplicidade, distribuição, inatividade, pontuação, enriquecimento, privacidade e formulários.
  Consulte `lib/secoes-configuracoes.js` para papel, flag e disponibilidade, e
  `pages/configuracoes-page.jsx` para o mapa `TELA_DA_SECAO`. Uma seção nova precisa das duas
  entradas; leitura e edição podem ter permissões distintas.
- Preserve importação/exportação, ações em massa, atividades, histórico,
  arquivo/lixeira e anonimização conforme as flags e os contratos existentes.
  Uma tela introdutória de Kanban não substitui essas funcionalidades.

## Administração e notificações

- A página de tenant mantém `TenantIdentitySection`, `TenantStatusSection`,
  `TenantModulesSection` e `TenantFeaturesSection`. Contratação de módulos e
  ativação de funcionalidades são controles distintos.
- Identidade mantém `fusoHorario` em formato IANA, sugestões do navegador,
  validação pelo backend e atualização para o valor canônico após salvar.
- Remoção de acesso a módulos pede confirmação. Exclusão de tenant mantém
  confirmação digitada do subdomínio. Durante revalidação, preserve formulários
  e dados já carregados; mostre falhas e progresso na região correspondente.
- O `SinoNotificacoes` permanece no rodapé da `AppSidebar` para usuários autenticados.
  `src/modules/notificacoes/lib/notificacoes.js` resolve os destinos de CRM, Core
  (`core/anonimizacao_pendente` → `/crm/configuracoes/privacidade#pendencias-anonimizacao`)
  e Atendimento (`atendimento/uso_ia_80`, `atendimento/uso_ia_100` →
  `/atendimento/uso-ia?mes=…`; `atendimento/template_status` → `/atendimento/templates`;
  `atendimento/lead_quente` e `atendimento/dados_para_revisar` →
  `/atendimento/inbox?conversa=<dados.conversaId>`), aceitando apenas caminhos internos no
  fallback `dados.rota`.
  Avisos `core/evento_falho` (`aparenciaDaNotificacao === 'aviso'`) apenas marcam como lida
  no clique, sem navegar.
- A área master inclui `/admin/armazenamento` e `/admin/uso-ia` (com edição de teto mensal)
  via `AdminShell` ao lado de `/admin/tenants`.
- O contador de notificações usa recarga periódica própria. A orientação de não
  adicionar polling ao Kanban não remove essa atualização das notificações.

### Biblioteca de arquivos enviáveis (S2-D01)

O upload usa `authApi.upload` (multipart) e a leitura, URL assinada curta aberta em aba nova (a aba
abre antes da chamada para não cair no bloqueio de pop-up). O botão "Enviar da biblioteca" fica no
compositor ao lado do clipe e usa o mesmo envio de mensagem do back (fila e janela de 24 h).

## Validação de integrações

Execute `pnpm check`. Ao alterar os contratos compartilhados, confira também
rotas aninhadas, navegação por perfil, restauração de sessão, refresh concorrente
entre HTTP e socket, upload multipart e download com nome de arquivo. Use mocks
ou dados de teste quando necessário e informe quais fluxos foram verificados com
o backend real. Build e testes locais não comprovam essa integração externa.

## Agenda (S2-B03)

O módulo `agenda` tem entrada própria no `modules-registry` (rota `/agenda`, flag `agenda.base`) e
uma página sob demanda (`TELAS.agenda`) atrás do `PortaoDaAgenda`. A grade é CSS grid (sem biblioteca de calendário); a
conta de posição e colisão fica em `agenda/lib/grade.js` e a de datas no fuso do tenant em
`lib/calendario.js`, ambas testadas com `node --test` (imports relativos, sem `@/`). A tela não mexe
no kanban. Para uma página nova do módulo (ex.: configuração de recursos), acrescente em `pages`
da entrada `agenda`, sem criar outro módulo.
