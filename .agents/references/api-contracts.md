# Contratos de API e Feature Flags — Flow CRM Frontend

Resumo dos contratos HTTP/Socket consumidos por `src/services/` e `src/modules/`. Use como
referência rápida ao integrar endpoints sem adivinhar payloads.

## Envelope HTTP (`src/services/api.js` e `src/services/api-error.js`)

- **Base URL:** `VITE_API_URL` (padrão local `http://localhost:3000`). Cookie enviado por padrão via
  `credentials: 'include'`; apenas rotas `/public` (em `/f/:token`) usam `credentials: 'omit'`.
- **Sucesso:** `{ statusCode, data }` — `apiRequest` desembrulha automaticamente e devolve `data`.
  Status `204` retorna `null`.
- **Erro canônico:** `{ statusCode, data: null, error: { code, message, fields?, details? }, requestId }`.
  Normalizado em `ApiError` com `{ status, code, message, fields, details, requestId, retryAfter? }`.
  - `fields`: `Record<string, string[]>` (leia primeiro erro com `getFieldError(err, 'campo')`).
  - `429`: cabeçalho `Retry-After` numérico é anexado em `err.retryAfter`.
  - `403` de contratação/rollout (`MODULE_NOT_ENABLED`, `FEATURE_NOT_ENABLED`): detectado por
    `isAccessError(err)` e exibido via `AcessoIndisponivel` (mensagens amigáveis do front).
- **Upload / Download:**
  - `authApi.upload(path, formData)`: `POST` sem fixar `Content-Type` (o navegador define o boundary).
  - `authApi.download(path, json)`: `POST` com `responseType: 'blob'`, retorna `{ blob, filename }`
    lido de `Content-Disposition` (`src/services/content-disposition.js`).

## Contratos críticos de sessão e concorrência

- **Bootstrap:** `GET /auth/session` (tenant) e `GET /auth/session?scope=admin` (master) retornam
  `200 { accessToken: null, user: null }` quando deslogado (sem disparar refresh) ou
  `{ accessToken, user }`.
- **Identificador de usuário:** o backend envia `userId`; `createAuthSession` normaliza para
  `user.id` preservando os demais campos (`nome`, `email`, `role`, `tenantId`, `mfaAtivo`,
  `modulosAtivos`, `featuresAtivas`).
- **Preferências do usuário:** `GET /auth/preferencias` retorna `{ menu: { recolhido, gruposAbertos } }`
  (padrão `false`/`[]`). `PUT /auth/preferencias` mescla parcialmente `{ menu: { recolhido?,
gruposAbertos? } }` (ao menos um campo; `gruposAbertos`: até 30 itens de 1 a 40 caracteres e a
  lista enviada SUBSTITUI a anterior) e responde `200` com as preferências completas. Erros: `400`
  (`VALIDATION_ERROR`/`INVALID_JSON`), `401`, `403`.
- **Escopo explícito:** login, ativação, MFA, refresh e logout preservam `scope` (`tenant` ou
  `admin`).
- **Concorrência otimista:** edições de lead, oportunidade e cards Kanban enviam
  `expectedUpdatedAt`. Conflito retorna `409` (com `details.atual` quando aplicável); duplicidade
  de lead retorna `409` com `DUPLICATE_WARNING` ou `DUPLICATE_BLOCKED` e `details.duplicados`.
- **Campos obrigatórios ao mover no quadro comercial:** erro com código `CAMPOS_OBRIGATORIOS` e
  `error.fields` mapeado pelo `CamposObrigatoriosDialog`.

## Catálogo de Feature Flags ativas no frontend

Consulte sempre por `temFeature(user, flag)` ou `podeVer({ feature, algumaFeature, roles, moduleKey }, user)`
em `src/lib/acesso.js`. Flag ausente na sessão = desligada.

| Flag                                | Constante / origem                                                                                        | O que habilita na interface                                                                                                    |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `crm.listas`                        | `CRM_FEATURES.LISTAS`                                                                                     | Configurações › Listas (status, origem, motivos, tipos, tags)                                                                  |
| `crm.layout`                        | `CRM_FEATURES.LAYOUT`                                                                                     | Configurações › Layout do lead e visualização customizada                                                                      |
| `crm.arquivo`                       | `CRM_FEATURES.ARQUIVO`                                                                                    | Abas Ativos · Arquivados · Lixeira e ações de arquivo/restauro                                                                 |
| `crm.atividades`                    | `CRM_FEATURES.ATIVIDADES`                                                                                 | Abas Atividades e Histórico na ficha do lead                                                                                   |
| `crm.timeline`                      | `CRM_FEATURES.TIMELINE`                                                                                   | Filtros por categoria na aba Histórico                                                                                         |
| `crm.duplicidade`                   | `CRM_FEATURES.DUPLICIDADE`                                                                                | Checagem ao vivo, diálogo de duplicados e mesclagem                                                                            |
| `crm.regras`                        | `CRM_FEATURES.REGRAS`                                                                                     | Regras dinâmicas de obrigatoriedade/visibilidade de campos                                                                     |
| `crm.inatividade`                   | `CRM_FEATURES.INATIVIDADE`                                                                                | Selo “Esfriando”, filtro e configurações de inatividade                                                                        |
| `crm.massa`                         | `CRM_FEATURES.MASSA`                                                                                      | Edição em massa (até 200 leads) e exportação CSV/colunas extras                                                                |
| `crm.cnpj`                          | `CRM_FEATURES.CNPJ`                                                                                       | Lupa de enriquecimento por CNPJ e configurações de mapeamento                                                                  |
| `crm.distribuicao`                  | `CRM_FEATURES.DISTRIBUICAO`                                                                               | Regras de distribuição, grupos e opção “Automático”                                                                            |
| `crm.permissoes`                    | `CRM_FEATURES.PERMISSOES`                                                                                 | Matriz de permissões por campo (`edit` / `view` / `hidden`)                                                                    |
| `crm.assistente`                    | `CRM_FEATURES.ASSISTENTE`                                                                                 | Configurações › Assistente, coluna `BOT` em permissões e autoria                                                               |
| `crm.score`                         | `CRM_FEATURES.SCORE`                                                                                      | Pontuação de leads, faixas, selo de score e recálculo                                                                          |
| `crm.lgpd`                          | `CRM_FEATURES.LGPD`                                                                                       | Base legal, opt-out de marketing, privacidade e anonimização                                                                   |
| `crm.formularios`                   | `CRM_FEATURES.FORMULARIOS`                                                                                | Construtor de formulários, links, respostas, alertas e `/f/:token`                                                             |
| `crm.forecast`                      | `CRM_FEATURES.FORECAST`                                                                                   | Página Forecast (`/crm/forecast`) e aba Assertividade                                                                          |
| `crm.orcamentos`                    | `CRM_FEATURES.ORCAMENTOS`                                                                                 | Seção Orçamentos no painel do negócio (S2-D02)                                                                                 |
| `crm.quadro_comercial`              | Backend (`quadro.api.js`)                                                                                 | Quadro comercial de pipelines (`/crm/negocios`)                                                                                |
| `kanban_universal.quadros_entidade` | Backend (`quadro.api.js`)                                                                                 | Exibição de quadros de entidade (pipelines) na galeria do Kanban                                                               |
| `kanban_universal.vinculo_entidade` | `use-projetos-do-lead.js`                                                                                 | Vínculo card ↔ lead (`CardVinculo` e aba Projetos no lead)                                                                     |
| `atendimento.canal_whatsapp`        | `ATENDIMENTO_FEATURES`                                                                                    | Gestão de canais do WhatsApp (`/atendimento/canais`)                                                                           |
| `atendimento.ia`                    | `ATENDIMENTO_FEATURES`                                                                                    | Uso mensal de IA no Atendimento (`/atendimento/uso-ia`)                                                                        |
| `atendimento.inbox`                 | `ATENDIMENTO_FEATURES`                                                                                    | Caixa de entrada, etiquetas de conversa e socket `/atendimento`                                                                |
| `agenda.base`                       | `AGENDA_FEATURE` (`configuracoes/lib/google-calendar.js`), `AGENDA_FEATURES.BASE` (`agenda/constants.js`) | Cartão Google Calendar em `/configuracoes`; aba Agendamentos da ficha e bloco do painel da conversa (junto do módulo `agenda`) |

### Google Calendar da agenda (S2-B04)

Código em `src/modules/configuracoes/` (`api/google-calendar.api.js`, `hooks/use-google-calendar.js`,
`lib/google-calendar.js`, `components/google-calendar-*.jsx`). Conexão **por usuário**.

- `GET /agenda/google/estado` → `{ configurado, mensagem, conexao: null | { estado: 'conectada' | 'reautorizar', contaGoogle, conectadaEm, ultimoErro }, vinculos[] }`, cada vínculo com `sincronizacao: { pendentes, falhas }`, `leitura: 'ok' | 'google_indisponivel' | null` e `lidoEm` (ISO da última leitura de ocupado). `configurado=false` = tela que ensina, sem botão. O cartão mostra "Última sincronização em …" com o `lidoEm` mais recente (`ultimaLeituraDoGoogle`) e um aviso quando algum vínculo está `google_indisponivel`. O front nunca recebe nem guarda token.
- `POST /agenda/google/conectar` → `{ url }` (`window.location.assign`). O retorno do Google chega em `/configuracoes?google=conectado` ou `?google=erro&motivo=negado|estado_invalido|estado_expirado|falha_google|nao_configurado`; o cartão mostra o aviso por motivo e limpa o parâmetro.
- `DELETE /agenda/google/conexao` (confirmação destrutiva; eventos já criados no Google permanecem), `GET /agenda/google/calendarios`, `PUT|DELETE /agenda/google/vinculos/:recursoId` (`{ calendarioId }`), `POST /agenda/google/sincronizacao/reprocessar`.
- `details.motivo`: `reautorizar` (409, pede Reconectar) e `nao_configurado` (503). Vínculo: DONO/MASTER qualquer recurso; OPERADOR só o profissional com o seu `usuarioId` (`recursosVinculaveis`; o back decide com 403).
- Cobertura: `e2e/google-calendar.spec.js`.

### Agendamentos na ficha e painel da conversa (S2-B08 e S2-E03)

Código em `src/modules/agenda/` (`api/reservas.api.js`, `hooks/use-reservas.js`, `lib/agendamentos.js`,
`components/`), na aba da ficha (`crm/components/agendamentos/aba-agendamentos.jsx`) e no painel
(`atendimento/inbox/components/painel-da-conversa.jsx`, `painel-lateral.jsx`). Só aparecem com o
módulo `agenda` em `modulosAtivos` **e** a flag `agenda.base` (`agendaDisponivel`).

- `GET /agenda/pessoas/:pessoaId/reservas?limite=` → `{ fuso, proximas[], passadas[] }` (datas em ISO UTC; mostrar no `fuso` do tenant).
- `POST /agenda/reservas` `{ pessoaId?, recursoId, servicoId, inicio, chaveDeIdempotencia }` → `{ reserva, criada, atividadeRegistrada }` (201; 200 se a chave repetiu). Horário ocupado: 409 com `details.motivo`.
- `POST /agenda/reservas/:id/cancelar` e `POST /agenda/reservas/:id/remarcar` `{ inicio }`. Escrita: DONO, MASTER e OPERADOR.
- Apoio do diálogo: `GET /agenda/servicos?ativo=true`, `GET /agenda/recursos?ativo=true`, `GET /agenda/recursos/:id/horarios-livres?servicoId&de&ate`.
- "Mover a oportunidade ao agendar" é opcional (desligado) e usa o `PATCH /crm/oportunidades/:id/status` de sempre; só etapas abertas. Se falhar, o agendamento fica e a tela avisa.
- Painel da conversa: `GET /crm/leads/:id/resumo-para-conversa` → `{ pessoaId, total, comOrcamentos, oportunidades[{ id, funilId, funilNome, etapaId, etapaNome, valor, moeda, orcamento }] }` (até 10 abertas; 404 se a pessoa é oculta ao papel). Chave `crmKeys.resumoParaConversa(id)`, dentro do prefixo `leads()`.
- Cada bloco do painel carrega sozinho (falha parcial). Painel fixo em telas `>= 1536 px` (preferência `flow:inbox:painel-lateral`), gaveta abaixo; tecla `P`. O espaço `EspacoDasAcoesDoPainel` é do botão "Enviar anamnese" (S2-E02).
- Cobertura: `e2e/crm-agendamentos-da-ficha.spec.js`, `e2e/atendimento-painel-da-conversa.spec.js`.

### Pontuação da conversa (S2-E06)

Nome na tela: "Interesse" (a nota das regras do CRM, `selo-score.jsx`, chama-se "Perfil"; chaves,
faixas e API não mudam). Só
informação: nunca move etapa, atribui, silencia o bot nem vai ao cliente. Leitura no CRM
(`crm/api/pontuacao.api.js`, `hooks/use-pontuacao.js`, chaves `crmKeys.pontuacoes()` / `pontuacaoDaPessoa(id)` /
`pontuacoesEmLote(ids)`), configuração no Atendimento (`atendimento/api/pontuacao.api.js`, `hooks/use-pontuacao.js`,
`atendimentoKeys.pontuacaoRegra()`).

- `GET /crm/leads/:id/pontuacao-da-conversa` → `{ leadId, score 0..100, faixa { chave, rotulo, cor } | null, explicacao[{ sinal, rotulo, pontos }], tendencia 'subiu'|'caiu'|'estavel'|null, historico[], calculadoEm } | null` (`null`: sem conversa pontuada, recurso desligado ou pessoa anonimizada).
- `GET /crm/pontuacao-da-conversa?leadIds=a,b` (até 100) → `{ itens: { [leadId]: { score, faixa } } }`. A lista de Negócios (`GET /crm/oportunidades`) já traz `pontuacao: { score, faixa } | null` por item e aceita `faixaPontuacao=<chave>` e `ordem=pontuacao`.
- `GET|PUT /atendimento/configuracoes/pontuacao` (DONO e OPERADOR leem, MASTER não; só DONO grava, com `versaoAtual`: 409 se outra pessoa salvou, 400 em `pesos.*` / `faixas.<n>.*` por campo) e `POST .../previa` (só DONO, não grava) → `{ total, mudaram, media, porFaixa[{ chave, rotulo, cor, atual, previa }] }`. Gravar recalcula as notas em segundo plano.
- Cores do contrato (`cinza|azul|amarelo|laranja|verde|vermelho`) viram tokens em `crm/lib/pontuacao.js` (`classeDoMarcador`); o rótulo da faixa e o número sempre aparecem junto.
- `SeloPontuacao` (`crm/components/selo-pontuacao.jsx`) é o único selo: com `explicacao` abre o balão "Por que esta nota?" (pontos com sinal `+25` / `−20`, tendência e a frase de privacidade); só com `{ score, faixa }` (lista) é um selo simples. Aparece no painel da conversa (bloco `pontuacao`, só com pessoa vinculada), no cabeçalho da ficha (`lead-cabecalho.jsx`) e na coluna "Pontuação" de Negócios › Lista, com o filtro `?faixa=` (faixas vindas da configuração; sem leitura, o filtro some).
- Seção "O que mais conta" (`/atendimento/configuracoes/pontuacao`): pesos agrupados, faixas editáveis, "Restaurar padrão" (volta pesos e faixas, mantém ligado/desligado), prévia com debounce (`ATRASO_DA_PREVIA_MS`), confirmação antes de salvar. Regras puras em `atendimento/lib/pontuacao.js`, textos em `pontuacao-textos.js`.
- Cobertura: `e2e/pontuacao-da-conversa.spec.js`.

### Tela da Agenda da equipe (S2-B03)

Rota `/agenda` (`PortaoDaAgenda` + `TELAS.agenda`; sem o módulo `agenda` **e** a flag `agenda.base`
a rota redireciona e o item some do menu, entrada `agenda` em `modules-registry.js`). Código em
`src/modules/agenda/` (`api/quadro.api.js`, `hooks/use-quadro.js`, `lib/calendario.js`, `lib/grade.js`,
`lib/recusas.js`, `components/grade-da-agenda.jsx`, `lista-da-agenda.jsx`, diálogos `*-na-agenda-dialog.jsx`).

- `GET /agenda/quadro?data=AAAA-MM-DD&dias=1..31&recursoId?` → `{ fuso, dias[{data,diaSemana,inicio,fim}], recursos[{...recurso, expediente[{diaSemana,inicio:"HH:MM",fim}], bloqueios[{id,recursoId,tipo,motivo,inicio,fim,escopo}]}], reservas[], truncado }`. Dia = 1 chamada com `dias=1` (colunas = recursos); semana = `dias=7` a partir da segunda, filtrada em UM recurso (colunas = dias). Reserva traz `recursoNome`, `servicoNome` e `pessoaNome` (só o nome).
- `GET /agenda/reservas?de=&ate=&recursoId=` (mesma leitura em lista, janela máxima de 31 dias) existe no back, mas a tela usa o quadro.
- `POST /agenda/reservas/:id/cancelar` aceita `{ motivo?: 'cliente' | 'equipe' }` (padrão `equipe`).
- Pessoa do agendamento: busca por `POST /crm/leads/search` e cadastro rápido por `POST /crm/leads` (nome, telefone, e-mail), o mesmo fluxo do CRM; o link "Cadastro completo" leva a `/crm/leads/novo`.
- Papéis: DONO e OPERADOR editam; MASTER só lê (`PAPEIS_QUE_EDITAM_A_AGENDA`). O back de escrita (`EQUIPE`) ainda aceita MASTER; a trava é só da tela.
- Recusas 409 do C14 (`details.motivo`) viram texto em `lib/recusas.js` e a tela relê o quadro; não duplicar os textos.
- Estado na URL: `?data=&visao=semana&recurso=`. Arrastar (mouse) e o diálogo "Remarcar" (teclado, atalho R) chamam o mesmo `remarcar`. Atalhos: T, J, K, D, W, N (o shell já usa `[`, `?`, `/`, ⌘K e G+letra).
- Cobertura: `e2e/agenda.spec.js` e `node --test src/modules/agenda/**/*.test.js`.

### Entender imagens: chave e nota "lido por IA" (S2-D05)

Código em `src/modules/atendimento/` (`api/entender-imagens.api.js`, `hooks/use-entender-imagens.js`,
`lib/entender-imagens.js` e `-textos.js`, `components/configuracoes/entender-imagens.jsx` dentro da
seção Bot, `inbox/components/nota-da-leitura.jsx` na bolha). Só DONO com a flag `atendimento.ia`
mexe na chave; o recurso nasce DESLIGADO (custa tokens de imagem e envia a foto a um provedor de IA).

- `GET|PUT /atendimento/configuracao/entender-imagens` (`PUT` com `{ ligado }`) → `{ ligado, disponivel, limites: { porConversaNaHora, porTenantNoDia, megabytesPorImagem } }`. `disponivel: false` = o ambiente não tem o provedor de visão (a tela avisa que nada será lido). Chave `atendimentoKeys.entenderImagens()`.
- `GET /atendimento/conversas/:id/mensagens`: cada mensagem pode trazer `leituraDaImagem: { tipo, nota } | null`. A bolha mostra `nota` abaixo da foto com o selo fixo "Lido por IA, confira" (`notaDaLeitura`); `null` deixa a bolha como sempre foi. A nota é só ajuda: o bot nunca confirma pagamento por ela.
- Textos de custo e privacidade vêm de `TEXTOS_ENTENDER_IMAGENS` (limites vêm do back, não são fixos na tela).
- Cobertura: `e2e/entender-imagens.spec.js`, `lib/entender-imagens.test.js`, `api/entender-imagens.api.test.js`.

### Importar página do site por URL (S2-C02)

Código em `src/modules/atendimento/` (`api/paginas-importadas.api.js`, `hooks/use-paginas-importadas.js`,
`lib/paginas-importadas.js` e `-textos.js`, `components/configuracoes/bloco-paginas-importadas.jsx`,
`formulario-importar-pagina.jsx` e `linha-da-pagina.jsx`, dentro de `secao-base.jsx`). Só DONO com a
flag `atendimento.ia`. O bloco "Páginas do site" fica abaixo da FAQ e dos dados fixos.

- `GET /atendimento/conhecimento/documentos` → `{ itens, limites: { paginasImportadas, importacoesPorHora, documentos, ... } }`. A tela usa só os itens com `origem: 'url'` (`url`, `importadoEm`, `estado`, `motivoErro`, `totalTrechos`). Chave `atendimentoKeys.documentosDaBase()`, dentro do prefixo `conhecimento()`. Enquanto alguma página está `enviado` ou `processando`, a lista é lida de novo a cada 4 s.
- `POST .../documentos/importar-url` com `{ url }` → 201 (página nova) ou 200 (a URL já existia: reimportou) com `{ documento, criado, mudou, truncado }`. `POST .../documentos/:id/reimportar` (corpo `{}`) → 200 igual. `DELETE .../documentos/:id` exclui.
- Erros: 400 `VALIDATION_ERROR` com `details.motivo` (endereço: `url_invalida`, `protocolo_nao_aceito`, `credenciais_na_url`, `porta_nao_aceita`, `endereco_privado`, `dns_falhou`, `redirecionamento_invalido`, `redirecionamentos_demais`; página: `tipo_nao_aceito`, `pagina_grande`, `pagina_inacessivel`, `tempo_esgotado`, `bloqueada_pelo_robots`, `sem_texto`), 409 (`limite_de_paginas` 50, `limite_de_documentos`, `importacao_em_andamento`, `conteudo_duplicado`), 429 (`limite_por_hora` 10), 503 (`armazenamento_indisponivel`). A mensagem do back já vem em português e diz o que fazer: a tela só escolhe o título (`erroDaImportacao`) e mostra o texto.
- A tela confere o endereço antes de enviar (`validarEndereco`: vazio, espaço, esquema, credenciais, porta) e nunca chama o back com URL que já sabe recusar. O aviso fixo diz que só entra conteúdo público e que o texto da página vira conhecimento do bot.
- "Reimportar" troca o texto da MESMA página (sem duplicar); se nada mudou, o aviso é "A página não mudou desde a última importação". Excluir pede confirmação.
- Cobertura: `lib/paginas-importadas.test.js` e `e2e/importar-pagina.spec.js` (importar, progresso, reimportar, excluir, erros do servidor, teclado e 360 px sem rolagem horizontal).

### Perguntas sem resposta viram sugestão de conteúdo (S2-C06)

Código em `src/modules/atendimento/` (`api/lacunas.api.js`, `hooks/use-lacunas.js`, `lib/lacunas.js` e
`-textos.js`, `components/configuracoes/bloco-lacunas.jsx` e `linha-da-lacuna.jsx`, ligados em
`secao-base.jsx`; `dialog-item-base.jsx` ganhou a prop opcional `inicial`). Só DONO com a flag
`atendimento.ia`. O bloco "Perguntas sem resposta" fica entre a FAQ/dados fixos e as páginas do site.

- `GET /atendimento/conhecimento/lacunas?situacao=aberta|resolvida|ignorada` → `{ itens, resumo: { abertas, ignoradas, resolvidas }, retencaoDias }`. Item: `id`, `pergunta` (já mascarada pelo back), `total`, `situacao`, `primeiraVez`, `ultimaVez`, `nosUltimosSeteDias`, `nosUltimosTrintaDias`, `reaberta`. O back já devolve ordenado (mais frequente nos últimos 30 dias primeiro). Chaves `atendimentoKeys.lacunasDaBase(situacao)` e `lacunasTodas()` (sob `conhecimento`).
- `POST .../lacunas/:id/ignorar | resolver | reabrir` (corpo `{}`) → `{ id, situacao }`; 404 se a pergunta já saiu pela retenção (90 dias). Toda decisão invalida `lacunasTodas()`.
- "Adicionar conteúdo" abre o `DialogItemBase` da FAQ com `inicial = { pergunta, resposta: '' }` (`inicialDaFaq`, cortada em `FAQ_PERGUNTA`). NUNCA salva sozinho: só quando o dono clica em Salvar cria a FAQ (`POST /atendimento/conhecimento/faq`) e, em seguida, chama `resolver`; se o `resolver` falhar, o aviso manda usar "Já respondido". FAQ cheia (`quantidadeQueConta >= FAQ_ITENS`) desabilita a ação e avisa.
- A pergunta é texto do cliente: sempre texto puro (React escapa), nunca HTML. Texto de privacidade fixo no rodapé do bloco (só texto mascarado, sem nome, telefone nem conversa; `retencaoDias`).
- Acessibilidade: filtros em `role="group"` com `aria-pressed`; cada ação é um `button` com nome que cita a pergunta; sem rolagem horizontal em 375 px.
- Cobertura: `lib/lacunas.test.js`, `api/lacunas.api.test.js` e `e2e/perguntas-sem-resposta.spec.js` (ordem e números, ignorar por teclado, já respondido, voltar, adicionar conteúdo sem salvar sozinho, estados vazios, erro de carga, celular).

### Biblioteca de arquivos enviáveis (S2-D01)

Código em `src/modules/atendimento/` (`api/arquivos-enviaveis.api.js`, `hooks/use-arquivos-enviaveis.js`,
`lib/arquivos-enviaveis.js` e `-textos.js`, `components/configuracoes/secao-arquivos.jsx`,
`area-de-soltar-arquivo.jsx`, `dialog-arquivo-enviavel.jsx`, `linha-do-arquivo.jsx`, e no compositor
`inbox/components/botao-enviar-da-biblioteca.jsx` e `enviar-da-biblioteca-dialog.jsx`). Seção
"Arquivos" em Atendimento > Configurações (DONO, flag `atendimento.ia`); o botão do compositor vale
para DONO e OPERADOR com a flag `atendimento.inbox`. Chave `atendimentoKeys.arquivosEnviaveis()`.

- `GET /atendimento/arquivos-enviaveis` → `{ itens, uso: { arquivos, ativos, espacoBytes }, limites }`. A API nunca devolve o id do arquivo no armazenamento.
- `POST` multipart (`authApi.upload`; campos `nome`, `quandoEnviar`, `tags` antes do `arquivo`) → 201. 400 com `details.motivo` (`executavel_recusado`, `tipo_nao_aceito`, `extensao_nao_bate`, `sem_conteudo`, `acima_do_limite`), 409 (`limite_de_arquivos` 50, `limite_de_espaco` 200 MB, `duplicado`). A tela confere extensão e tamanho antes (`validarArquivoEscolhido`); o back confere os bytes.
- `PATCH /:id` (`nome`, `quandoEnviar`, `tags`, `estado: 'ativo' | 'arquivado'`), `DELETE /:id` (`bytesApagados`), `GET /:id/url` (URL assinada de até 300 s, aberta em aba nova) e `POST /:id/enviar { conversaId }` (envio manual; 422 `JANELA_FECHADA` fora das 24 h, 409 se arquivado).
- O bot enxerga só os 20 primeiros arquivos ativos (`ARQUIVOS_NO_PROMPT_DO_BOT`); a tela avisa quando há mais. A ferramenta `enviar_arquivo` nasce desligada e só sugere (modo sombra); quem libera é a tela de Autonomia.
- Cobertura: `lib/arquivos-enviaveis.test.js` e `e2e/arquivos-enviaveis.spec.js` (estado vazio, envio por botão, executável recusado, editar, arquivar, filtrar, remover, enviar do compositor e janela fechada). Pendente: o envio por arrastar e soltar só é coberto pelo seletor (o `drop` usa o mesmo tratamento).

### Orçamento pelo bot: rótulo na bolha e as duas ações (S2-D04)

- `GET /atendimento/conversas/:id/mensagens`: cada mensagem pode trazer `orcamentoEnviado: { numero } | null` (o PDF do orçamento que o bot enviou). A bolha mostra "Orçamento nº X enviado" acima do documento (`inbox/lib/orcamento-enviado.js`, `rotuloDoOrcamentoEnviado`); `null` deixa a bolha como sempre.
- As ações `montar_orcamento` e `enviar_orcamento` aparecem sozinhas na tela de Autonomia (título, explicação e "o que pede aprovação" vêm do back, `textos-do-dono.js`); nascem desligadas e exigem a flag `crm.orcamentos`. "Enviar" só vai até "Pede minha aprovação".
- Na lista de aprovações, o texto vem pronto do servidor (`item.resumo`): "Montar orçamento: 2 x Limpeza com 5% de desconto, total R$ 190,00. Passa do teto de 10%: só o dono pode aprovar" e "Enviar o orçamento nº 3 (R$ 700,00) ao cliente". Nada no front monta valor.
- Cobertura: `inbox/lib/orcamento-enviado.test.js`. Sem tela nova (sem e2e novo).

### Catálogo estruturado de produtos e serviços (S2-AJ02)

O catálogo é do CRM (tabela `catalogo_item`, flag `crm.catalogo`); a tela mora em Atendimento >
Configurações > "Catálogo" (`/atendimento/configuracoes/catalogo`), logo depois da Base de
conhecimento, porque o bot lê as duas. Código em `src/modules/atendimento/` (`api/catalogo.api.js`,
`hooks/use-catalogo.js`, `lib/catalogo.js` e `-textos.js`, `components/configuracoes/secao-catalogo.jsx`
e `components/configuracoes/catalogo/*`). Chaves `atendimentoKeys.catalogoTodos()` e `catalogoItens()`.
As rotas antigas `/crm/catalogo` seguem na tela do CRM (`config-catalogo/`) e no orçamento.

- Leitura: qualquer papel. Escrita: só DONO e MASTER (403 para o OPERADOR; a tela esconde os botões, o back decide).
- `GET /crm/catalogo/itens?busca&tipo&categoria&estado=atuais|ativos|inativos|arquivados|todos&limite` → `{ itens, truncado, total, limites: { itensPorEmpresa: 500, componentesPorItem: 30, linhasDaImportacao: 500 }, categorias }`. A tela pede `estado=todos&limite=500` uma vez e filtra no cliente (`filtrarItens`).
- `GET /crm/catalogo/itens/:id`, `POST /crm/catalogo/itens` (201), `PUT /crm/catalogo/itens/:id` com `versao` obrigatória, `POST .../:id/arquivar` e `.../desarquivar` (desarquivado continua inativo). `GET .../:id/auditoria` existe no back; a tela ainda não o usa.
- Item: preço sempre em centavos inteiros (`preco: { centavos, aPartirDe } | null`, `null` = sob consulta), `precoEspecial` (menor que o preço, início e fim opcionais) e `precoVigente` calculado no back; `composicao` até 30 componentes de nomes únicos (`incluso`, `opcional` com `precoAdicionalCentavos`, `nao_incluso`); `prazo: { texto, valor, unidade: 'dias' | 'horas' } | null`. O formulário guarda o preço como texto mascarado e converte por `campoParaCentavos` (nunca ponto flutuante).
- Erros: 400 `VALIDATION_ERROR` com `fields` por caminho (`composicao.2.precoAdicionalCentavos`, `precoEspecial.fim`), mapeados para as chaves do formulário por `chaveDoFormulario`; 409 `RESOURCE_CONFLICT` com `fields.nome` ou `fields.codigo` (vai no campo), `fields.versao` (alerta com "Recarregar o item", que faz `GET :id` e reabre o formulário na versão atual) e limite de 500 itens (campo `nome`).
- `POST /crm/catalogo/importacao/previa { texto }` → `{ linhas: [{ numero, acao: 'criar' | 'atualizar' | 'erro', nome, item, erros: [{ coluna, mensagem }] }], resumo, podeImportar, colunasReconhecidas, colunasIgnoradas }`; `POST /crm/catalogo/importacao { texto }` → `{ criados, atualizados }`, tudo ou nada (400 com qualquer erro). O botão Importar só liga depois de uma prévia com `podeImportar`; mexer no texto descarta a prévia.
- `GET /crm/catalogo/exportacao` → `{ nomeDoArquivo, conteudo }` (CSV `;` com BOM); a tela baixa com `salvarBlob`, sem somar outro BOM.
- Cobertura: `lib/catalogo.test.js`, `api/catalogo.api.test.js` e `e2e/catalogo-estruturado.spec.js` (lista e filtros, vazio, criar com composição, validação, 409 de versão, prévia com erro e válida, arquivar e desarquivar, exportar, operador, celular). O `e2e/catalogo.spec.js` é da tela antiga do CRM.

### Lembretes e anamnese da agenda (S2-B06 e S2-B07)

Código em `src/modules/atendimento/` (`api/lembretes.api.js`, `hooks/use-lembretes.js`,
`lib/lembretes.js` e `-textos.js`, `components/configuracoes/secao-lembretes.jsx`,
`lembretes-template.jsx`, `lembretes-anamnese.jsx` e `components/situacao-dos-lembretes.jsx`). Seção
"Lembretes" em Atendimento > Configurações (DONO, flags `atendimento.ia` para a página e
`atendimento.inbox` para a API). Chaves `atendimentoKeys.lembretes()` e `estadoDosLembretes(ids)`.

- `GET/PUT /atendimento/lembretes/configuracao` (DONO): `{ configurada, configuracao, opcoes, templatesSugeridos }`; o PUT grava a configuração inteira (`lembrete: '24h' | '2h' | 'desligado'`, `confirmacaoAtiva`, `templates.{confirmacao,lembrete,anamnese}` = `null` ou `{ nome, idioma, variaveis[], comBotoes }`, `anamnese.{padrao, servicos[]}`). 400 com `fields`. Sem linha gravada o back devolve o padrão (24 h e confirmação ligadas, sem template).
- `GET /atendimento/lembretes/reservas?ids=a,b` (DONO e OPERADOR, até 50; `emBlocos` quebra) → por reserva `{ confirmacao, lembrete, confirmadaPeloClienteEm, anamnese: { situacao, motivo } }`. `useEstadoDosLembretes` não lança: sem acesso fica sem selo (`retry: false`).
- Template da Meta: nome `^[a-z0-9_]+$`, idioma `pt_BR`, variáveis na ordem de {{1}}, {{2}}…; a anamnese exige `link`. O modelo sugerido (`templatesSugeridos`) é só texto para cadastrar na Meta; "Usar o modelo sugerido" preenche o rascunho. A aprovação é pendência humana.
- Selo na reserva: `SituacaoDosLembretes` (detalhe da reserva na agenda e `ItemDeAgendamento` da ficha, prop `lembretes`) mostra presença (confirmou, pediu para remarcar), lembrete, confirmação e anamnese (pendente | enviada | preenchida) com o motivo de "não enviado". Sem dados, não renderiza.
- Cobertura: `lib/lembretes.test.js`, `api/lembretes.api.test.js` e `e2e/lembretes.spec.js` (janela, template e modelo, validação, anamnese por serviço, sem formulário, celular, só o dono). Pendente: sem e2e do selo na reserva (coberto no back e por `lib`).

### Simulador mais útil (S2-AJ06)

Código em `src/modules/atendimento/` (`lib/simulador.js` e `simulador-cenarios.js`,
`components/configuracoes/simulador-conversa.jsx`, `simulador-turno.jsx`, `simulador-cenarios.jsx`,
`por-que-respondeu-dialog.jsx`; seções compartilhadas com o "Ver fonte" do inbox em
`inbox/components/fonte-da-resposta-secoes.jsx` e `inbox/lib/fonte-da-resposta.js`).

- `POST /atendimento/simulador` agora devolve `fonte` (formato da fonte do C04 mais `precedencia` AJ08 e `travaComercial` AJ09, ou `null`) e `ferramentas`; `lerRodada` os guarda em cada turno. "Por que o bot respondeu isso" abre o mesmo painel do "Ver fonte" com esses dados (nenhuma chamada extra; a rodada simulada não é gravada).
- "Começar de um cenário": seis cenários por segmento em `simulador-cenarios.js` (dados versionados, sem rota). Escolher põe a 1ª mensagem no campo, sem enviar; depois de cada turno a próxima vai ao campo. "Voltar a este turno" (`voltarAoTurno`) e "Reiniciar" só mexem na conversa em memória.
- "Salvar como caso de teste" usa `rascunhoDoTurnoSimulado` (`lib/testes-do-bot.js`) e o mesmo `navigate(..., { state: { rascunhoDoCaso } })` do 👍/👎 do A17: abre o formulário do A16 preenchido, sem salvar.
- Rótulos de motivo: `TEXTOS_SIMULADOR.motivos` e `TEXTOS_RESUMO.motivos` (inbox) ganharam `afirmacao_sem_fonte`, `divergencia_de_fontes` e os códigos das promessas proibidas.
- Cobertura: `lib/simulador.test.js`, `lib/simulador-cenarios.test.js`, `lib/testes-do-bot.test.js`, `inbox/lib/fonte-da-resposta.test.js`, `e2e/atendimento-simulador.spec.js` e `e2e/testes-do-bot-ouro-avaliacoes.spec.js`.
