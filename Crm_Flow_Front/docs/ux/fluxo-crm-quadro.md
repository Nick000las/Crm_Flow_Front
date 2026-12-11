# Fluxo CRM × quadro de vendas (S2-005 e S2-006): auditoria, antes × agora × meta

Fecha o M0 da Sprint 2. O S2-005 pedia a auditoria das jornadas de uso diário entre o CRM (ficha,
lista) e o quadro de vendas; o S2-006, implementar o que sobrasse acima da meta. As Ondas 2 a 6 já
tinham entregado quase tudo (menu, editor de funil, modelos, mover entre funis, dias e probabilidade
num lugar só, Entrada, Negócios Quadro | Lista, painel do negócio, Ganhou/Perdeu). Este documento
mede o estado **atual** no código e nos e2e (não de memória), registra o que a S2-006 mudou e o que
ainda fica de fora.

**Método.** "Clique" conta cada clique ou toque, inclusive abrir um seletor (`SelectSimples` = 2:
abrir e escolher; `NativeSelect` = 1 a 2). Digitar e rolar não contam. "Gesto" = arrastar. "Antes" é
a seção 5 de [funis-e-navegacao.md](funis-e-navegacao.md) (medida antes da Onda 3). Onde há e2e que
conta cliques, ele é citado; quem conta é o próprio teste (`expect(cliques)`).

## 1. Mapa atual das jornadas

Componentes centrais (todos em `src/modules/crm/`): `pages/negocios-page.jsx` (Negócios, Quadro |
Lista, rota filha do `KanbanLayout` só para herdar o socket), `pages/quadro-page.jsx` +
`components/quadro/*` (colunas, card, faixas Ganhou/Perdeu, diálogos), `components/negocio/painel-negocio.jsx`
(painel do negócio, rota filha `/crm/negocios/oportunidades/:id`), `components/lead-sheet.jsx` +
`components/oportunidades/*` (ficha da pessoa, aba Oportunidades) e `components/funil-editor/*`
(editor de funil, `?editar=funil`).

1. **Lead novo.** Do quadro: "Adicionar em <coluna>" (`ColunaQuadro`) → `NovoCardDialog`, aba
   "Novo lead" → `LeadForm` sem etapa (`camposDaPessoaNova`) → "Criar". Da lista de pessoas: "Novo
   lead" → ficha em modo criar → Salvar (cai no funil padrão). Telas: nenhuma troca (diálogo/Sheet).
2. **Mover de etapa.** Arraste (`useMoverCard`, otimista) ou menu "Mover para…" do card (sempre
   visível no toque). Etapa que exige campo: `CamposObrigatoriosDialog` no momento do arraste.
3. **Abrir o card e editar a pessoa.** Card → painel (Sheet, rota filha, o quadro continua atrás) →
   "Editar pessoa" (edição rápida: nome, telefone, e-mail) → "Salvar alterações" → fechar (foco volta
   ao card). Ficha completa a 1 clique ("Abrir ficha completa").
4. **Ficha ↔ quadro.** Quadro → ficha: card → "Abrir ficha completa". Ficha → card (**novo, S2-006**):
   aba Oportunidades → "Ver no quadro" em cada negócio (`ItemOportunidade`), que abre Negócios no
   funil dele (ganho/perdido na visão "Ganhos / Perdidos") com o card em destaque, centralizado e com
   o foco. Painel → quadro (**novo**): "Ver no quadro" quando o quadro atrás não é o do negócio
   (aberto pela Lista, por link/notificação ou depois de mudar de funil).
5. **Ganho/perdido e Pós-venda.** Faixas Ganhou/Perdeu no rodapé ao arrastar; Perdeu pede o motivo
   em lista (`PerdeuDialog`). No painel, botões Ganhou/Perdeu. O card de Pós-venda nasce pela
   automação configurada na origem (aba Automações do editor de Vendas). Para vê-lo: ficha → aba
   Oportunidades → "Ver no quadro" (novo) ou seletor de funil.
6. **Segunda venda para a mesma pessoa (novo, S2-006).** Card → painel → "Nova oportunidade" →
   `OportunidadeDialog` com o funil do negócio aberto já sugerido (`funilDaNovaOportunidade`) e etapa
   automática → "Criar oportunidade". Cria só a oportunidade (`POST /crm/leads/:id/oportunidades`),
   nunca outra pessoa. Também segue possível pela ficha (aba Oportunidades) e pelo "Adicionar" da
   coluna com "Lead existente".
7. **Achar pelo nome e trocar de funil.** Busca do quadro (por funil, servidor, debounce 300 ms);
   Lista de Negócios com busca, etapa, status e responsável (por funil). Trocar de funil: seletor no
   topo (`NativeSelect`), que mantém visão e busca (`paramsAoTrocarDeFunil`).
8. **Celular (390 px).** Menu "Mover para…" sempre visível no toque, alça de arraste `touch-none`,
   painel em tela cheia com Mover para…, Ganhou, Perdeu, Nova oportunidade, Abrir ficha completa e
   Editar pessoa ao alcance, sem rolagem lateral da página (medido no e2e).

Jornadas da seção 10 do plano: criar funil por modelo (`NovoFunilDialog`), adicionar/renomear etapa
sem sair do quadro (lápis → aba Etapas), mover para outro funil (`MoverFunilDialog`), pós-venda na
origem (`AutomacaoNaOrigem`), dias para esfriar num lugar só (`EtapaPainel`).

## 2. Antes × agora × meta

| #   | Jornada                                       | Antes (seção 5, pré-Onda 3)                                                     | Agora (medido)                                                                                                                            | Meta                        | Cumpre?                | Prova                                                                   |
| --- | --------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ---------------------- | ----------------------------------------------------------------------- |
| 1   | Criar lead (pessoa + oportunidade) no quadro  | 3 cliques + digitação, form com todos os campos                                 | **3** (Adicionar, aba "Novo lead", Criar) + digitação; form ainda com todos os campos visíveis da pessoa                                  | ≤ 3 cliques e 20 s          | Sim\*                  | Código (`novo-card-dialog.jsx`); 20 s depende dos campos do tenant      |
| 2   | Mover de etapa                                | 1 gesto ou 2 cliques; popup só se exigir                                        | **1 gesto** ou **2** cliques (menu, etapa); popup só com campo obrigatório                                                                | 1 gesto; popup só se exigir | Sim                    | `ganhou-perdeu.spec.js`, `fluxo-crm-quadro.spec.js` (celular: 2 toques) |
| 3   | Ver e editar a pessoa a partir do card        | Ver 1; editar e fechar **5** (abria a ficha, aba Dados, Editar, Salvar, fechar) | Ver **1**; editar e fechar **4** (card, Editar pessoa, Salvar, Fechar), sem sair do quadro                                                | Sem sair do quadro          | Sim                    | `painel-negocio.spec.js`                                                |
| 4a  | Ficha → card no quadro                        | **Sem link**: "Ver funil" abria só o funil principal; depois buscar o nome      | **1** ("Ver no quadro" na aba Oportunidades; +1 se a ficha abriu em Dados): funil certo, card em destaque e com foco                      | Link visível, 1 clique      | Sim                    | `fluxo-crm-quadro.spec.js`                                              |
| 4b  | Quadro → ficha                                | 1 (card abria a ficha)                                                          | **2** (card → painel → "Abrir ficha completa"); o resumo da pessoa já está no 1º clique                                                   | Link visível                | Sim                    | `painel-negocio.spec.js`                                                |
| 4c  | Painel → quadro (aberto pela Lista/link)      | Não existia painel                                                              | **1** ("Ver no quadro"; só aparece quando o quadro atrás não é o do negócio)                                                              | Caminho de volta visível    | Sim                    | `fluxo-crm-quadro.spec.js`                                              |
| 5   | Ganho / perdido com motivo                    | Ganho 1 gesto; perdido 1 gesto + 3; pela ficha 7                                | Ganho **1 gesto, 0 cliques**; perdido **1 gesto + 2**; no painel Ganhou **1**, Perdeu **3**                                               | ≤ 2 cliques                 | Sim                    | `ganhou-perdeu.spec.js`                                                 |
| 5b  | Ver o card nascer no Pós-venda                | Trocar de funil e procurar                                                      | Ficha → aba Oportunidades → "Ver no quadro" = **1–2**; ou seletor de funil (1–2) e o card na 1ª etapa                                     | —                           | Sim                    | `fluxo-crm-quadro.spec.js` (caso Pós-venda)                             |
| 6   | Segunda venda para a mesma pessoa             | Card → ficha → Nova oportunidade → Criar = 3–5 (funil padrão; outro funil +2)   | **3** a partir do card (card, Nova oportunidade, Criar), no funil do card; pela lista de pessoas 4 (linha, aba, Nova, Criar)              | ≤ 3, sem duplicar a pessoa  | Sim                    | `fluxo-crm-quadro.spec.js` (confere 0 `POST /crm/leads`)                |
| 7   | Achar oportunidade pelo nome                  | 1 clique + digitação, só no funil aberto                                        | Igual: **1 + digitação** (≈ 0,3 s de debounce + 1 requisição); em outro funil +1–2 (seletor). Não há busca em todos os funis              | ≤ 5 s                       | Sim\*\*                | Código (`filtros-do-quadro.jsx`, `negocios.spec.js`)                    |
| 7b  | Trocar de funil                               | 2 (seletor)                                                                     | **1–2** (`NativeSelect`, mantém visão e busca)                                                                                            | —                           | Sim                    | `negocios.spec.js`                                                      |
| 8   | Celular: mover, ganhar, perder, editar        | Não medido; arraste sem `touch-action`                                          | Mover **2** toques; Ganhou **2** (card, Ganhou); Perdeu **4** (card, Perdeu, motivo, Confirmar); editar pessoa **4**; sem rolagem lateral | Tarefas comuns no celular   | Sim                    | `fluxo-crm-quadro.spec.js` (390 × 844, toque)                           |
| 9   | Criar funil por modelo                        | Não existia modelo: 6 cliques + ~20 para montar as etapas                       | **3** (Novo funil, modelo, Criar) ou **4** renomeando                                                                                     | ≤ 4 cliques e 1 min         | Sim                    | `novo-funil.spec.js`, `funil-fluxo-completo.spec.js`                    |
| 10  | Adicionar / renomear etapa sem sair do quadro | 5 (trocava de tela) / 3 saindo do quadro                                        | Adicionar **2** ("+", Adicionar etapa) + nome; renomear **1** + Enter; no quadro (lápis +1)                                               | ≤ 3, sem sair do quadro     | Sim                    | `funil-editor.spec.js`                                                  |
| 11  | Mover negócio para outro funil                | Impossível (≥ 10 com contorno, perdia histórico)                                | **3** (menu, "Mover para outro funil…", Mover); outro funil +1                                                                            | ≤ 3                         | Sim                    | `mover-funil.spec.js`                                                   |
| 12  | Configurar o pós-venda                        | ~11 cliques, no funil de destino                                                | **7** no funil de **origem** (lápis, aba Automações, destino 2, etapa inicial 2, Salvar)                                                  | Sozinho, 1ª tentativa       | Falta teste com pessoa | `automacao-origem.spec.js`                                              |
| 13  | Achar onde mudar os dias para esfriar         | 3 lugares                                                                       | **1 lugar** (editor → etapa → "Esfria após"): lápis, Editar etapa, Salvar = 3; Inatividade só lê e linka                                  | ≤ 30 s, um lugar só         | Sim                    | `dias-e-probabilidade.spec.js`                                          |

\* Os 20 s dependem de quantos campos o tenant mostra no formulário de criação (fricção F2).
\*\* Cumpre no funil aberto; atravessar funis custa o seletor (fricção F3).

**Nenhuma jornada ficou acima da meta em cliques.** As duas que só se confirmam com pessoa (12 e
"explicar a diferença entre os funis") ficam para o teste de fim de marco (regra 3 da seção 10).

### Comparação com o mercado

| Padrão                         | HubSpot                        | Pipedrive                           | Kommo                   | Flow (agora)                                                     |
| ------------------------------ | ------------------------------ | ----------------------------------- | ----------------------- | ---------------------------------------------------------------- |
| Criação rápida no quadro       | "+" na coluna, form curto      | "+" na coluna, form curto           | "Lead rápido" na coluna | "Adicionar" na coluna; form ainda longo (F2)                     |
| Painel lateral ao abrir o card | Sim (preview do deal)          | Abre página do deal                 | Sim (card lateral)      | Sim (painel com pessoa, tarefa, histórico)                       |
| Campo obrigatório no arraste   | Sim (propriedades por estágio) | Sim (campos obrigatórios por etapa) | Sim                     | Sim (por regra de campo; por funil ainda não, pendência de back) |
| Ganho/perdido em 1 gesto       | Arraste para a coluna          | Faixas Ganhou/Perdeu no rodapé      | Zona de soltar          | Faixas no rodapé + botões no painel; motivo em lista             |
| Do contato ao deal no quadro   | Card do deal na ficha, link    | Deal na ficha, link para o pipeline | Lead abre no funil      | "Ver no quadro" na aba Oportunidades e no painel (S2-006)        |
| Segunda venda, mesma pessoa    | "+ Deal" na ficha              | "+ Deal" na pessoa                  | "+ Lead" no contato     | "Nova oportunidade" no painel (3 cliques) e na ficha             |
| Busca entre funis              | Busca global                   | Busca global                        | Busca global            | Só por funil (F3)                                                |

## 3. Fricções restantes, por gravidade

| #   | Gravidade | Fricção                                                                                                                                                                             | Proposta                                                                                                                                                                          | Onde mexe / risco com o Kanban                                                                           |
| --- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| F1  | Incomoda  | Card além dos 50 primeiros da coluna (`CARDS_POR_PAGINA`) não é destacado ao chegar por "Ver no quadro": o quadro abre no funil certo, mas o card só aparece ao rolar/carregar mais | Pedir ao back o card por id junto (`/cards/por-ids` já existe) e inseri-lo no topo da coluna quando faltar; ou abrir o painel do negócio por cima                                 | Só CRM (`quadro-page.jsx`, `use-quadro.js`); usa o contrato `por-ids` do Kanban sem mudá-lo. Risco baixo |
| F2  | Incomoda  | "Novo lead" no quadro mostra todos os campos visíveis da pessoa, não 3 a 5 (HubSpot/Pipedrive): os 20 s da meta dependem do tenant                                                  | Formulário curto (nome, telefone, valor) com "Mais campos" que expande; obrigatórios por regra continuam aparecendo                                                               | CRM (`novo-card-dialog.jsx`, `lib/quadro.js` `camposDaPessoaNova`). Sem Kanban                           |
| F3  | Incomoda  | Busca só no funil aberto; ⌘K não acha pessoas nem negócios                                                                                                                          | Opção "Todos os funis" na Lista de Negócios (o back já aceita `GET /crm/oportunidades` sem `pipelineId`) e, depois, resultados de negócios no ⌘K                                  | Lista: só CRM. ⌘K: shell (`command-palette.jsx`). Sem Kanban                                             |
| F4  | Incomoda  | Ficha aberta pela lista de pessoas abre na aba Dados: o "Ver no quadro" fica a 2 cliques e a segunda venda a 4                                                                      | Mostrar no cabeçalho da ficha o negócio principal "Funil › Etapa" como link para o card (precisa do `pipelineId` da oportunidade principal no `GET /crm/leads/:id`, hoje ausente) | CRM back (campo novo na leitura do lead) + `lead-cabecalho.jsx`. Sem Kanban                              |
| F5  | Cosmético | O destaque do card fica enquanto a entrada do histórico durar (voltar do painel reaplica o foco)                                                                                    | Limpar o `state.cardEmDestaque` depois de focar (`navigate(..., { replace: true, state: null })`)                                                                                 | Só CRM                                                                                                   |
| F6  | Cosmético | Negócios continua dentro do `KanbanLayout` (status de conexão do Kanban na Lista) e a galeria `/kanban` ainda lista os quadros de funil                                             | Ver P1–P4 em [funis-e-navegacao.md](funis-e-navegacao.md)                                                                                                                         | Kanban (dono do módulo)                                                                                  |

Nenhuma fricção "bloqueia" ficou aberta.

## 4. O que a S2-006 mudou (front, sem tocar o Kanban)

- **Ficha → card:** `lib/card-no-quadro.js` (`temCardNoQuadro`, `destinoDoCardNoQuadro`,
  `estaFechada`); link "Ver no quadro" em `ItemOportunidade`, calculado em `AbaOportunidades`. Não
  aparece em arquivado, na lixeira, em funil desativado ou oculto para o papel.
- **Card em destaque:** `CardQuadro` lê `state.cardEmDestaque` (`cardEmDestaque`), marca o `li` com
  `aria-current="true"` e anel, centraliza e foca o título (o teclado segue do card; sem animação).
- **Painel → quadro:** `quadroMostraOCard` decide se o painel mostra "Ver no quadro" (Lista, outro
  funil, fechado fora da visão "Ganhos / Perdidos"). Navega com `replace`, então o voltar não reabre
  o painel. Por link direto, fechar o painel devolve o foco ao card se ele estiver no quadro atrás.
- **Segunda venda:** botão "Nova oportunidade" no painel (some com a pessoa anonimizada), reaproveita
  `OportunidadeDialog` com a nova prop `pipelineInicial` (`funilDaNovaOportunidade` em
  `lib/oportunidades.js`: o preferido se ativo, senão o padrão, senão o primeiro ativo).
- **Testes:** `lib/card-no-quadro.test.js`, `lib/oportunidades.test.js` e `e2e/fluxo-crm-quadro.spec.js`
  (ficha → card, ganho → visão de fechados, painel → quadro, segunda venda em 3 cliques sem
  `POST /crm/leads`, celular 390 px com toque).

## 5. Risco com o kanban-universal

Nada em `src/modules/kanban` nem em `kanban-universal` foi alterado. O destaque usa só o `state` da
rota e componentes do CRM (`components/quadro/`). Continuam valendo os riscos P3 (o `Outlet context`
do `KanbanLayout` fornece o socket) e P4 (a flag do quadro de entidade). A proposta de F1 usaria o
endpoint `cards/por-ids` como está; qualquer campo novo no corpo exigiria mudar o schema estrito do
Kanban, por isso fica fora (P8 em [funis-e-navegacao.md](funis-e-navegacao.md)).
