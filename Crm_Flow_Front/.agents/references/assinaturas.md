# Assinaturas (M9.1 a M9.4, M9.6 a M9.8)

Uso interno da Matiz: como ela cobra as empresas da plataforma. Contrato: handoff do front M9, no
repositório do back. Código em `src/modules/assinaturas/`.

- **Acesso:** `PORTAO_ASSINATURAS` (módulo contratado, DONO ou OPERADOR). Botões seguem `permissoes` de
  `GET /assinaturas/opcoes`, por `useOpcoes().permissoes`; na sessão de suporte, o back manda tudo `false`.
  Não compare o papel na tela.
- **MASTER:** `modulosDaEmpresa` (`src/modules/admin/lib/modulos.js`) só oferece o módulo à empresa
  `plataforma-interna`.
- **Clientes:** nascem das empresas; não há "novo cliente" e o nome não se edita. `faltando` usa o mesmo
  caminho dos campos do formulário (`endereco.cep`).
- **PATCH:** só o que mudou (`soOQueMudou`, `corpoDoCliente`); `null` apaga. `limites` vai inteiro.
- **Versões:** preço ou condição cria versão (`criaVersao`), e o formulário avisa que quem já assina não
  muda. Nome, descrição e arquivar não criam.
- **Módulos do plano:** `alternarModulo` marca os exigidos (`requer`) e desmarca os dependentes.
- **Cupom:** código, tipo, valor e duração não mudam depois de criados.

## O ciclo (M9.2)

- **Gravar:** só com `permissoes.editarAssinatura`. O que cada situação permite está em
  `acoesDaAssinatura` (`lib/ciclo.js`).
- **Resposta:** toda ação passa por `useAcaoDaAssinatura`: a resposta vira o detalhe da tela; no erro
  (409), tudo é relido e o diálogo mostra a mensagem.
- **Prévia:** contratar e trocar usam `FormularioComPrevia`, que confirma com o mesmo corpo e o `previaHash`
  dela (a rota da prévia não aceita o campo). No 409 em `previaHash`, calcula de novo e pede outra
  confirmação.
- **Troca:** `lerTroca` manda só o que mudou. `planoId` adota a versão atual, então "manter o plano" não o
  envia; `addons` é a lista inteira.
- **Datas:** `renovaEm` e `periodoFim` são o primeiro dia do período seguinte; `textoDoPeriodo` mostra a
  véspera.
- **Cancelar:** sem `quando`, vale a regra. Retomar e tirar cupom pedem confirmação.
- **Regra `assinaturas.ciclo`:** em `/assinaturas/regras`, só DONO, sobre `src/modules/regras/`
  ([regras-do-tenant.md](regras-do-tenant.md)). Não há tela geral `/regras`. O padrão sem regra
  (`REGRA_PADRAO`) copia o do back.
- **Quitada:** o estado `quitada` é "Sem valor a cobrar", e não "paga".

## Cobrança pelo Asaas (M9.3)

- **Cartão de crédito:** nunca há formulário aqui; o cliente paga na página do Asaas.
- **Ações:** só com `situacaoDoAsaas(opcoes).configurado` (`lib/asaas.js`) e `permissoes.editarAssinatura`. O
  selo do sandbox é `SeloDeTestes`.
- **Cliente:** `CobrancaDoCliente`. O `PUT` leva sempre `origem` e `cartaoAutomatico` (`corpoDaCobranca`): sem o
  segundo, a API desliga o cartão. O 409 em `cliente` leva ao campo que falta na ficha.
- **Como a cobrança chega:** `TextoDoEnvio` lê a origem do cliente. Não escreva esse texto à mão.
- **Reembolso:** `reembolsaPeloAsaas` (Pix ou cartão) devolve na hora: sem data nem forma na tela, embora a API
  as exija no corpo. O boleto é só registro. `saldoAReembolsar` soma `acrescimoCentavos` e desconta
  `reembolsoPedidoCentavos`.
- **Fora da cobrança:** `PagamentosForaDaCobranca`; "Devolver" só na sobra.
- **Envio da próxima cobrança:** vai antes de ela nascer, e a API ainda não mostra o link nem a falha dele.

## Pix Automático (M9.3b)

- **Conta da empresa:** `PixAutomaticoSection`, em Minha conta, só para o DONO; o suporte vê sem o botão. As
  situações saem de `descreverPixAutomatico` (`configuracoes/lib/pix-automatico.js`): `null` esconde o cartão.
- **QR Code:** sempre desenhado de `copiaECola` (`imagem` pode vir `null`). O `GET` só se repete com ele na tela.
- **Oferta:** `pixAutomatico` no mesmo `PUT` da cobrança (`corpoDaCobranca`). Desligar, ou voltar para manual, com
  a autorização `ativa` passa por `conferirCobranca`. Com ela ativa, a tela trava o cartão automático.
- **Débito:** `asaas.debito` vira aviso em `avisosNoAsaas`; com ele, `link` é `null` e não é falha. O código do
  banco fica só em `detalhe`.
- **409 em `debito`:** não tem campo na tela; `ErroAoSalvar` e `ConfirmationDialog` mostram a mensagem da API.

## Fatura e nota fiscal (M9.5)

- **Fatura:** `PaginaDaFatura` (`components/fatura.jsx`) serve a conta da empresa (`/configuracoes/faturas/:id`) e a
  Matiz (`/assinaturas/assinaturas/:id/cobrancas/:cobrancaId/fatura`). "Pagar" só na conta da empresa.
- **Imprimir:** quem tem `data-folha` sai sozinho no papel, em cores claras (`@media print` em `src/index.css`).
- **`periodoFim`:** é o primeiro dia do período seguinte, como na cobrança: use `textoDoPeriodo`.
- **Notas:** `/assinaturas/notas`. Os textos de cada estado saem de `descreverNota` (`lib/notas.js`); os botões, de
  `podeEmitir` e `podeCancelar` da API, e só com `permissoes.editarAssinatura`.
- **Emitir de novo:** cria outra nota, com `id` novo, e pede confirmação. A resposta costuma vir `processando`: a
  lista é relida uma vez, e há o botão "Atualizar".
- **Nota na cobrança:** traz menos campos que a da lista (sem `faltando`), então `pendente` tem um texto só.
- **Regra `assinaturas.nota`:** sem regra ativa, a emissão está desligada. O documento do emissor começa em branco:
  o do contrato é um CNPJ de exemplo.

## Pagamento, atraso e suspensão (M9.4)

- **Selo:** `situacao` é um só, e `inadimplente` e `suspensa` escondem a pausa e o cancelamento agendados.
  Para decidir, use os campos: `estaPausada` e `temCancelamentoAgendado` (`lib/ciclo.js`).
- **Pagar:** `PagamentoDialog`, sem campo de valor. As formas são `formasDoPagamento` das opções,
  e não `formasPagamento` (as do plano). Vale também na cancelada: a dívida fica.
- **Depois de pagar:** `avisoComReativacao`, por `suspensaPor`: `regua` volta sem nada vencido, `master` só o
  MASTER desfaz (não prometa a volta), `null` a empresa já voltou.
- **Regra `assinaturas.regua`:** sem regra ativa, a régua está desligada. `suspensaoDias` é `null` sem
  `suspender`. As três regras (com `assinaturas.cobranca`) usam `RegraUnica` e `RegraEmDialogo`.
- **MASTER:** ao lançar pagamento, o 409 `RESOURCE_CONFLICT` com `details.cobrancas` mostra
  `CobrancasEmAberto`; escolher só preenche o formulário.

## Operações na cobrança (M9.6)

- **Valor:** `valorCentavos` é o original; o que se deve ou foi pago é `aPagarDe(cobranca)`
  (`lib/operacoes.js`). Use-o em botões, confirmações e somas.
- **Quando cabe:** `operacoesDaCobranca`. Os formulários saem de `OperacaoNaCobranca`, que fica sempre
  montado, e usam `useOperacaoDaCobranca` com `FormularioEmDialogo`.
- **Sem volta:** o reembolso e o desconto de 100% passam pela segunda pergunta (`conferir`).
- **Chave do reembolso:** uma por cobrança, até gravar ou até o 409 em `chave`. Sobrevive ao fechar o
  formulário: um envio sem resposta pode ter sido gravado, e chave nova devolveria duas vezes.
- **Desconto em %:** a tela mostra o resultado com o arredondamento do back (ao centavo, o meio sobe).
- **Histórico:** os `dados` de cada tipo estão no fim do handoff; `descreverEvento` mostra os que vierem.
- **MASTER:** só o pagamento manual se desfaz no painel (`podeDesfazerPagamento`): o de assinatura vem sem a
  chave `estornadaEm`.
- **Conta da empresa:** `PagamentosDaContaSection`, em Minha conta, só para o DONO.

## Métricas (M9.7)

- **Uma tela só:** `PainelDeMetricas` (`components/metricas/`), em `/assinaturas/metricas` e `/admin/metricas`.
  Cada página só busca na sua rota; no painel, o 404 é o módulo desligado.
- **Contas:** são do back. `lib/metricas.js` compara o mês atual (o último) com o anterior. `null` é "—", nunca
  zero, e não gera diferença.
- **Mês marcado:** `fechado: false` é "Em andamento" e `parcial: true` é "Incompleto" (`selosDoMes`).
- **Texto:** "pago depois do aviso", nunca como se o aviso fosse a causa.
- **Gráficos:** somem com um mês só ou tudo zerado; a tabela da seção traz os mesmos números.

## Migração de quem paga por fora (M9.8)

- **Tela:** `/assinaturas/migracao` (`MigracaoDialog`), com `FormularioComPrevia` e a prévia própria
  (`PreviaDaMigracao`). A lista é a única fonte da sugestão, então o diálogo guarda o item de quando abriu.
- **Data:** `data: null` é a sugerida, que acompanha o ciclo. `diaVencimento` só vai quando a data enviada é a
  sugerida (`lerMigracao`).
- **`migracao` na assinatura:** `avisoDaMigracao` ("Pago por fora até"); desfeita vem como `cancelada`, e o selo
  sai de `seloDe`, não de `situacao`.
- **Contratar cobra hoje:** a ficha de empresa ativa sem assinatura oferece a migração primeiro.
- **Métricas:** `migrados` tem coluna própria e não soma com os novos nem com "Entrou".
