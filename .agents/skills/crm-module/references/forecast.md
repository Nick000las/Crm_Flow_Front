# CRM — Forecast, Assertividade e Ciclo de Vida

Referência para `/crm/forecast` (`ForecastPage`, `ForecastPrevisao`, `ForecastAssertividade`) e
colunas/filtros de ciclo de vida na lista de leads.

## Previsão do Forecast (FC2 — flag `crm.forecast`, todos os papéis)

- **Estado na URL (`lib/forecast.js`):** período (`de`/`ate`), `pipelineId`, `responsavelId`,
  `agrupar` e lista aberta (`mes` + `tipo` ou `bloco`, mais paginação) ficam na URL via
  `lerConsulta`/`escreverConsulta`. Mudar filtro fecha a lista aberta.
- **Sem recálculo local:** nunca recalcule somas nem converta `null` em `0` (ou `"R$ 0"`). Renderize
  apenas o que `lib/forecast-vista.js` projeta a partir da API (`dinheiro` retorna `null` quando
  ausente). Sem `veValor`, gráfico e grupos operam em contagem.
- **Mês atual vem do servidor:** determine o mês atual por `resposta.hoje` (`tipoDoMes`), nunca pelo
  relógio local do navegador.
- **Estados e gráficos:**
  - `resposta.vazio` renderiza `ForecastVazio` com CTA “Criar oportunidade” (nunca gráfico zerado).
  - `camposDesligados` mostra `AvisoCamposDesligados` adaptado por `ehGestao`.
  - Gráfico em Recharts (`GraficoForecast`): realizado + ponderado empilhados e melhor caso como
    traço; clicar em um mês ou em `CardsBlocos` abre `ListaDoForecast` com scroll suave.
  - Agrupar por status exige pipeline selecionado e campo Status visível em `/fields`.
- **Atualização em lote de data prevista:** habilitada por `podeAtualizarData` (lista de abertas +
  campo editável). Usa `useSelecaoLeads` (`FORECAST.MAX_IDS`, atravessando páginas) e
  `AtualizarDataDialog`, que lista itens ignorados com motivo (`textoDoMotivo`) e recarrega tanto no
  sucesso quanto no erro.
- **Cache:** chaves `forecast*` vivem dentro do prefixo `crmKeys.leads()`. Ficha do lead abre em
  rota filha com `baseDoLead: ROTAS_CRM.FORECAST`.

## Assertividade (FC3 — flag `crm.forecast` + `DONO`/`MASTER`)

- Aba `?aba=assertividade` controlada por `lib/forecast-abas.js` (`abasVisiveis` via `podeVer`).
  Sem permissão, `abaDaUrl` cai em Previsão; um `403 FORBIDDEN` tardio esconde a aba sem exibir erro
  cru.
- Só a aba aberta é montada (evitando requisições duplicadas) e trocar de aba limpa os parâmetros da
  outra (`escreverAba`).
- Período (`de`, `ate`, `mes`) na URL (`lib/assertividade.js`): limitado ao último mês fechado
  calculado com o `fuso` da resposta (`ultimoMesFechado(fuso)`).
- **Porcentagem e faixas:** a porcentagem sai exclusivamente de `porcentagem(razao, casas)` (razão
  da API × 100; `null` → `—`, nunca `"0%"`). Nunca divida realizado/previsto no cliente. Faixas
  (`faixaDaAssertividade`) combinam cor semântica com número e rótulo textual.
- Meses `semDados` exibem apenas a barra realizada e o selo “Sem dados ainda”; `todosSemDados`
  exibe `AssertividadeVazia`.

## Ciclo de vida do lead (FC4 — sem flag)

- O lead entrega `ciclo_de_vida`, `oportunidades_abertas` (`0` é valor válido) e — apenas quando
  `dataConversao` está presente em `/fields` (`comDataConversao`) — `cliente_desde` e `ultima_compra`.
- Quatro colunas opcionais em `montarColunas` (fora do padrão, sem ordenação); sem `comDataConversao`,
  apenas Ciclo e Abertas. Célula formatada por `textoDaCelulaCiclo` e `SeloCiclo` (ciclo ausente
  nunca vira “Lead”). Datas usam `formatarMesAno`/`formatarDiaNoFuso` (`lib/ciclo-de-vida.js`).
- **Filtros fixos apenas na lista (`FiltrosFixos comCiclo`):** `cicloDeVida`, `clienteDesdeDe/Ate`,
  `ultimaCompraDe/Ate` (`AAAA-MM-DD` inclusivo, sem fim do dia) e `oportunidadesAbertasMin/Max`.
  `filtroComDataConversao` remove datas sem o gate; `montarConsulta` do quadro comercial sempre
  remove `CHAVES_FIXAS_CICLO`.
