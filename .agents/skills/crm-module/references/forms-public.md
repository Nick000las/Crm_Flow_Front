# CRM — Formulários (FM1–FM6) e Página Pública (`/f/:token`)

Referência completa do construtor de formulários, envio de links, página pública, respostas e
alertas em `src/modules/crm/`.

## Construtor em Configurações › Formulários (FM1 / FM2b — `crm.formularios`, `DONO`/`MASTER`)

- Componentes em `components/config-formularios/`, lógica em `lib/formularios.js` e
  `lib/alertas-formulario.js`; seleciona formulário por `?formulario=`.
- Um formulário combina campos elegíveis do CRM (`GET …/campos-elegiveis`, sem repetir `campoId`) e
  perguntas próprias (`pergunta: { id?, rotulo, ajuda, tipo, opcoes, sensivel }`, sem tipos
  `usuario`/`endereco`). Cada item usa `chaveLocal` (`campo:<id>`, `pergunta:<id>`, `nova-<n>`) como
  ID do arraste e chave de erros.
- **Rascunho e envio:** PUT completo (`corpoDoPut`, omitindo seções vazias sem título). `400` mapeia
  de volta pelos índices de `secoesEnviadas` (`errosDoFormulario`); `409` vai para `fields.nome`.
  Itens de campos desligados (`itensIndisponiveis`) ou campos sensíveis com `preencher` ativo
  (`preenchidosProibidos`) bloqueiam salvar até correção.
- Mutações residem em `FormularioAberto` (salvar remonta o editor por `atualizadoEm`, permitindo
  “Salvar e publicar” na sequência). Arraste entre seções usa `DndContext` + um `SortableContext`
  por seção (seção vazia = `useDroppable`), com alternativa por teclado (↑/↓ e seletor “Seção”).
- Versões publicadas são somente leitura (`GET …/versoes/:id`, `staleTime: Infinity`).

## Links na ficha do lead (FM2 — `crm.formularios`, todos os papéis)

- Aba **Formulários** (`components/formularios-da-pessoa/`, `lib/links-formulario.js`): lista
  formulários disponíveis (`GET /crm/formularios/disponiveis`) e histórico do lead
  (`linksDeFormulario(leadId)`, fora do prefixo `lead(id)`).
- O token só é devolvido na `url` de `POST …/:formId/link` (`201` criou, `200` devolveu ativo), logo
  “Copiar de novo” e “Gerar novo” repetem o POST. Caminhos relativos resolvem via `urlAbsoluta`.
- Cópia, WhatsApp (`wa.me/55` + 10/11 dígitos via `telefoneDoWhatsapp`) e QR Code (`QRCodeSVG`) são
  do frontend. Pessoa arquivada ou anonimizada bloqueia geração antes do `409` (`motivoSemEnvio`).

## Página pública (`/f/:token` — FM3 / FM4)

- Montada em árvore isolada em `src/main.jsx` (`formulario-publico-app.jsx`), **sem `AuthProvider`**,
  sem `/auth/me` e sem login. Aplica `<meta>` `no-referrer` e `noindex` antes da primeira chamada.
- Requisições usam `credentials: 'omit'`; o token existe apenas na URL.
- Reutiliza `CampoDinamico` (`campoDoItem`) e envia via `paraValorDeApi` omitindo vazios
  (`corpoDoEnvio`). Dispara `POST /aberto` uma vez após renderizar.
- `400` volta aos campos (`respostas.<chave>`, `aceite`, `nomeResponsavel`) preservando o link; `404`
  exibe indisponibilidade genérica; `429` usa `retryAfter` de `apiRequest`. Falhas transitórias não
  devem apagar as respostas preenchidas.

## Respostas, alertas e ciclo de vida (FM4 / FM5 / FM6)

- **Respostas (`RespostaDialog`):** selo “Revisar” para `escrita.revisao`, “Restrito” para `oculto`.
  “Usar este valor” faz `PUT` de um único campo (`payloadDeUmCampo`, `expectedUpdatedAt`) apenas em
  `valor_diferente` e campo editável; nunca altera a resposta original. O evento
  `formulario_respondido` no histórico abre o mesmo diálogo.
- **Alertas (FM5):** `rascunho.alertas` vai no mesmo PUT do formulário, reaproveitando
  `CondicaoDeCampo`. Na ficha, alertas não vistos aparecem acima das abas (`AlertasDaPessoa`);
  marcar como visto invalida `crmKeys.quadros()`. Cards exibem `SeloAlerta` (nível conhecido).
- **Ciclo de vida (FM6):** arquivar/excluir revogam links ativos (desarquivar/restaurar não reativa);
  anonimizar apaga valores das respostas e alertas (`respostasApagadas(lead)`); mesclar transfere
  tudo ao principal. Com `crm.formularios`, arquivar exige `ConfirmarArquivarDialog` e os diálogos
  de excluir/anonimizar exibem o aviso de links/respostas. Todas essas mutações invalidam
  `linksDeFormulario(id)`.
