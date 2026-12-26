---
name: auth-and-admin
description: Implementar e revisar autenticação (/login), sessões tenant e master, MFA por e-mail, recuperação de senha, configurações de conta (/configuracoes) e área administrativa de tenants (/admin) no frontend Flow CRM. Não usar para configurações do CRM (/crm/configuracoes).
---

# Autenticação, Conta e Administração — Frontend Flow CRM

Use esta skill ao trabalhar em `src/modules/auth/`, `src/modules/configuracoes/`,
`src/modules/admin/`, `src/hooks/create-auth-session.js`, `src/hooks/useAuth.js`,
`src/hooks/use-admin-auth.js` ou `src/services/session.js`.

Combine com [state-api-and-realtime.md](../../patterns/state-api-and-realtime.md),
[api-contracts.md](../../references/api-contracts.md) e
[module-integration.md](../../references/module-integration.md).

## Mapa de arquivos (`project-index`)

- **Auth, Conta e Admin:** [shell-auth-admin.md](../../references/project-index/shell-auth-admin.md)
- **Hooks de sessão e cliente HTTP:** [core-and-shared.md](../../references/project-index/core-and-shared.md)

## Sessões separadas (Tenant vs Master)

- Tenant (`AuthProvider` / `useAuth`) e Administração (`AdminAuthProvider` / `useAdminAuth`) mantêm
  sessões completamente independentes, com cookies httpOnly separados (`scope` `tenant` vs `admin`).
- **Bootstrap:** usa `GET /auth/session` (tenant) e `GET /auth/session?scope=admin` (master). Sem
  cookie válido retorna `200 { accessToken: null, user: null }` sem disparar `/auth/refresh`.
- **Resiliência de bootstrap:** tolera falhas transitórias de rede e `5xx` com 3 tentativas (`300`,
  `1000`, `2000 ms`). Se persistirem, exibe `SessionRecovery` preservando a URL — indisponibilidade
  não é logout. Falha do tenant não bloqueia `/admin`.
- **Normalização de usuário:** o backend retorna `userId`; `createAuthSession` normaliza para
  `user.id` preservando os demais campos. Fixtures de teste devem cobrir payloads reais com `userId`
  (sem `id`).
- **Revisão e limpeza de cache:** descarte respostas de revisões antigas após logout/novo login.
  Limpe o `queryClient` compartilhado ao entrar, restaurar ou sair da conta tenant.
- **Escopo em todas as etapas:** login, ativação, MFA e logout enviam o escopo da área (`tenant` ou
  `admin`). `MASTER` com tenant preserva `modulosAtivos` e `featuresAtivas`; apenas usuários sem
  tenant recebem listas vazias.
- **Releitura de `/me` (`useRecarregarSessaoAoAbrir`):** telas de configuração sensíveis a flags e
  `AcessoIndisponivel` chamam `recarregarUsuario()` ao abrir/trocar de seção para sincronizar flags
  alteradas depois do login (evitando cache defasado no menu).

## Fluxos de login, recuperação e MFA

- **Login por e-mail e limite de tentativas (429):** `Form submitOnEnter` e `Input enterKeyHint="go"`.
  Renderize apenas um desafio MFA por vez. Em HTTP 429 `RATE_LIMITED`, `useBloqueioDeTentativas`
  calcula o prazo real via `Retry-After` (`err.retryAfter`) e `BotaoDeEnvio` / `AnuncioDeBloqueio`
  (`src/components/envio-bloqueado.jsx`) travam o envio exibindo a contagem regressiva tabular e
  anunciando apenas transições ao leitor de tela; no passo de e-mail, o bloqueio vive em
  `use-login-flow.js` para sobreviver ao `restartLogin`.
- **Painel institucional (`AuthShell`):** mantém escopo `.dark` local nos logins tenant e master,
  mesmo quando o formulário usa tema claro. Título e formulário mudam juntos sem `key` artificial.
- **Recuperação de senha (`PasswordRecovery`):** compartilhada entre tenant e master via
  `POST /auth/password/forgot` e `POST /auth/password/reset` (código de uso único, 10 min, reenvio
  após 60 s). O e-mail digitado no login preenche a recuperação mesmo antes de clicar em Continuar.
  Após redefinir, autentica automaticamente via `/auth/login/password` com o escopo da área e
  `handleLoginResponse` (preservando MFA); se esse login falhar, informa que a senha foi salva e
  oferece voltar ao login sem reenviar o reset.
- **Configurações da conta (`/configuracoes`):** `AppearanceSection`, `InstallAppSection`,
  `AccountSection`, `MfaSection` e `PagamentosDaContaSection` (`GET /conta/pagamentos`, só o DONO e fora
  da sessão de suporte). Ligar MFA (`PUT /auth/mfa`) não exige senha; desligar
  (`DELETE /auth/mfa`) exige senha via `DisableMfaDialog` e sincroniza `syncMfaEnabled` na sessão.

## Aceite legal (M2)

- **Portão:** `app-routes.jsx` troca o app inteiro por `AceiteLegalPage` (`src/modules/legal/`)
  quando `temAceitePendente(user)` (`src/lib/legal.js`, lê `user.legal` de `/me`). Sem `AppShell`,
  os sockets dos módulos nem montam. O `/admin` não passa pelo portão.
- **Interceptor:** em `createAuthSession`, um 403 `ACEITE_LEGAL_PENDENTE` em qualquer chamada
  dispara `recarregarUsuario()` (via ref preenchida por efeito) e o novo `user.legal` liga o portão.
- **Tela de aceite:** um checkbox por item com `podeAceitar`; contrato de OPERADOR aparece sem
  checkbox. Aceita um por vez (`POST /legal/aceites`; 200 e 201 valem), relê o usuário; 409 relê e
  limpa as marcações. Sem nada próprio a aceitar, mostra a espera com "Verificar de novo" e "Sair".
- **Agendados:** `AvisoTermosAgendados` no `AppLayout` (`GET /legal/pendencias`).
- **Markdown:** sempre por `MarkdownSeguro` (`react-markdown` sem `rehype-raw`, HTML ignorado) e
  `DocumentoLegalDialog`, compartilhados entre tenant e MASTER.

## Guia de configuração (M3)

- **Mapa único:** `ITENS_DO_GUIA` em `src/lib/onboarding.js` liga cada `chave` estável do back a
  rótulo, descrição, rota, alvo `data-tour` e página do `modules-registry`. Item novo no back entra
  só ali. `pagina: null` é tela fora dos módulos (`usuario_convidado` leva à Equipe).
- **Quem vê:** `mostrarGuia(user)` — DONO com `user.onboarding` e `oculto: false`. A página `/guia`
  (`src/modules/onboarding/`) se guarda sozinha e leva ao Dashboard; o indicador com o score fica
  no rodapé da `AppSidebar`. O resumo do `/me` pode atrasar até 30 s; `GET /onboarding` não.
- **Sem marcação manual:** o estado vem do back. "Ir" navega com `state: { guia: chave }` e
  `useDestaqueDoGuia` (no `AppLayout`) espera o alvo e o destaca com o Driver.js.
- **Dispensa:** só com `podeDispensar`, via `ConfirmationDialog`; depois `recarregarUsuario()`. O
  409 `ONBOARDING_OBRIGATORIOS_PENDENTES` destaca `details.pendentes`.
- **Painel:** coluna "Guia" em `TenantsTable` (score + `descreverConclusao`; `null` vira "—") e aba
  "Guia" só de leitura no detalhe, ambas com `ChecklistDoGuia` / `useAdminRecurso`.

## Suporte, acessos e status (M4)

- **Três árvores em `main.jsx`:** páginas públicas (`/f/:token`, `/status`, em
  `pagina-publica-app.jsx`), a aba de suporte e o app normal. A aba de suporte é marcada por
  `prepararAbaDeSuporte` (`src/lib/aba-de-suporte.js`): `/sessao-suporte/:id` grava só o id no
  `sessionStorage` (por aba) e vira `/dashboard`. O painel abre com `window.open(..., 'noopener')`.
- **Sessão de suporte:** `SessaoDeSuporteProvider` (`src/modules/suporte/sessao/`) monta sem o
  `AuthProvider` do tenant e entrega o **mesmo `AuthContext`**: todo `useAuth()` funciona. O token
  vem de `POST /admin/impersonacoes/:id/sessao` pela sessão do painel, fica só em memória e é
  renovado 60 s antes do `exp` (sem refresh). `401 IMPERSONACAO_ENCERRADA` troca o app pela tela
  "A sessão de suporte terminou". `logout` = `POST .../encerrar` com o token do painel.
- **Modo leitura:** não há botão a botão. `FaixaDeSuporte` (no `AppShell`, prop `faixa`) mostra
  conta, modo e horário; os 403 `IMPERSONACAO_SOMENTE_LEITURA` / `ACAO_BLOQUEADA` disparam
  `flow-crm:suporte-bloqueio` e um `StatusToast`. Portão legal e guia não valem na sessão.
- **DONO:** `/acessos-suporte` (aprovar reduzindo, recusar, revogar, trilha); o sino
  `core/impersonacao_pedida` leva lá; cartão em Minha conta. `podeVerAcessosDoSuporte` guarda.
- **MASTER:** abas `Suporte` e `Acessos` no detalhe; `/admin/acessos` (log global) e
  `/admin/status` (incidentes e manutenções). Componentes compartilhados:
  `CartaoDoPedidoDeAcesso`, `TrilhaDoSuporteDialog`, `TabelaDeAcessos`.
- **Status público:** `src/modules/status/` usa `apiRequest` com `credentials: 'omit'`, relê a cada minuto e liga o feed Atom no `<head>`. Cores só por token semântico (`parcial` = destrutivo leve).
- **Equipe, `/convite` e papel trocado (U1):** [guia](../../references/equipe-da-empresa.md).

## Exportação e janela de cancelamento (M5)

- **Permissão:** o botão "Exportar" dos leads e o item "Exportar dados" do menu da conta seguem
  `usePermissaoDeExportar()` (`GET /crm/export/permissao`), não o papel: o OPERADOR exporta se o
  DONO liberar. A página `/exportar` (`src/modules/crm/pages/exportar-page.jsx`) guarda pela mesma
  query; abas "Quem pode exportar" e "Registro" só para o DONO fora da sessão de suporte.
- **Janela de 30 dias:** com `user.janelaExportacao`, `app-routes.jsx` troca o app inteiro por
  `JanelaDeExportacaoPage` (antes do portão legal; sem shell, logo sem sockets). Um
  `403 TENANT_CANCELADO` em qualquer chamada da sessão do tenant chama
  `forceLogout('conta-cancelada')` (`src/lib/conta-bloqueada.js`); o login lê `motivoDoLogout` do
  contexto e avisa que o prazo terminou.
- **Painel:** aba `Exportações` no detalhe do tenant, com `TabelaDeExportacoes`
  (`src/components/`), a mesma do DONO.

## E-mails da plataforma (M6.1)

- **Status público:** inscrição com confirmação dupla. Os links dos e-mails caem em
  `/status/confirmar?token=` e `/status/descadastro?token=` (caminhos combinados com o back;
  `/status/cancelar` segue como alias). `AcaoDoLink` faz o POST uma vez só. Na inscrição, 503
  `EMAIL_UNAVAILABLE` tem texto próprio.
- **Fim do trial:** `TenantTrialSection` no detalhe (`PUT /admin/tenants/:id/trial` com motivo via
  `MotivoDialog`). `trialAte` é o fim do dia no fuso do tenant: mostre sempre com
  `lib/trial.js` (`diaNoFuso`, `formatarDiaNoFuso`), nunca no fuso do navegador. O histórico
  recebe `fuso` para as linhas `trial_ate`. Limite de e-mails: `TenantLimiteEmailsSection`.

## Área Master (`/admin`) e armadilhas conhecidas

- Usa `AdminShell` próprio (sem `AppShell` nem `modules-registry.js`), mantendo `SkipLink`,
  `PwaStatus`, botão de tutorial (`useTour`), `ThemeToggle` e logout via `ConfirmationDialog`.
- **Lista (`/admin/tenants`):** busca por nome/subdomínio, filtro por status, linhas clicáveis
  (`data-interactive="true"`) e criação via `CreateTenantDialog`.
- **Detalhe (`/admin/tenants/:tenantId`):** abas `Dados` / `Histórico` / `Pagamentos` /
  `Aceites legais` / `Guia` / `Suporte` / `Acessos` / `Exportações` (`?aba=`; os
  painéis desmontam ao sair, então reabrir refaz o `GET`). Em `Dados`, seções independentes —
  `TenantIdentitySection` (`fusoHorario` IANA), `TenantStatusSection`,
  `TenantOrigemCobrancaSection`, `TenantModulesSection` (confirmação ao remover módulo) e
  `TenantFeaturesSection`. Exclusão só da empresa cancelada, via `DeleteTenantDialog`
  (nome e motivo no corpo do `DELETE`; 409 e `503` mantêm o diálogo aberto; `tenant-exclusao.js`).
- **Status e origem da cobrança (M1):** a troca sempre passa por `MotivoDialog` (motivo de 10 a 500
  caracteres, `lib/motivo.js`; o campo é sempre `CampoDoMotivo`). O seletor nunca oferece o status
  atual (`opcoesDeNovoStatus`); se o PUT devolver 409 `RESOURCE_CONFLICT`, a tela só recarrega.
  Histórico em `GET .../alteracoes`.
- **Padrão do trial (`/admin/trial`):** `lib/trial-padrao.js`. Não fixe esses prazos em outra tela.
- **Pagamentos manuais (M1):** `LancarPagamentoDialog` converte reais → centavos
  (`lib/pagamentos.js`), limita `pagoEm` a `hojeEmSaoPaulo()` e barra clique duplo com ref. O 409
  `DUPLICATE_WARNING` abre `PagamentoDuplicadoDialog` com `error.details.duplicados`; confirmar
  reenvia o mesmo corpo com `ignorarDuplicados: true`.
- **Documentos legais (`/admin/documentos-legais`, M2):** lista de versões com selos vigente e
  agendada; `PublicarDocumentoDialog` (Markdown com pré-visualização, vigência "agora" ou data e
  hora de Brasília enviada com `-03:00`, `lib/documentos-legais.js`) confirma antes de publicar,
  porque não há edição nem exclusão. O 409 de vigência aparece no campo. Aceites por tenant na aba
  `Aceites legais` (IP e user-agent).
- **Armazenamento (`/admin/armazenamento`):** somente leitura (`GET /admin/armazenamento`). Exibe o
  percentual devolvido pelo backend sem recalcular (`uso-da-cota.js` + `BarraDeUso`: aviso ≥ 80%,
  cota esgotada ≥ 100%), bytes em base decimal (`src/lib/bytes.js`) e tabela por empresa clicável.
- **Uso de IA (`/admin/uso-ia`):** consulta `GET /admin/atendimento/uso-ia?mes=` (`useUsoIaAdmin`),
  exibe gasto, limite, percentual e estado de permissão por empresa (`UsoIaTable`) e permite ajustar
  o teto mensal em reais via `TetoIaDialog` (`PUT /admin/tenants/:tenantId/atendimento/teto-ia`,
  `tetoCentavos: number | null`).
- **Métricas (`/admin/metricas`, M9.7):** a tela do módulo Assinaturas (`PainelDeMetricas`), só leitura.
- **Pedidos ao assistente (`/admin/assistente`, M8.2):** só leitura, `GET /admin/assistente/demandas`.
- **Armadilhas conhecidas:**
  1. `VerificationCode` precisa propagar `sessionScope` (ex.: `admin` em `admin-login-page.jsx`).
  2. Leia o usuário autenticado por `getResponseUser(response)` para manter a normalização `userId`
     → `user.id` também em `use-admin-auth.js`.
  3. Não remonte seções do detalhe do tenant por `key` após salvar — isso apaga o aviso de “salvo”.
