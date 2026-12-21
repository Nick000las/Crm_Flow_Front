---
name: financeiro
description: Implementar e revisar o módulo Financeiro (M7.1) do frontend Flow CRM — lançamentos a receber/pagar, parcelamento e recorrência, baixas com estorno e comprovante, contas, transferências, categorias e fluxo de caixa em /financeiro/*. Não usar para o forecast do CRM (/crm/forecast).
---

# Financeiro — Frontend Flow CRM

Use esta skill ao mexer em `src/modules/financeiro/`. Arquivos: [financeiro.md](../../references/project-index/financeiro.md). Contrato do back: `Back/docs/negocio/handoff-front-m7.md`.

## Acesso

- Módulo contratável `financeiro` (`user.modulosAtivos`), **só o DONO**. O menu (`MODULES` em `src/lib/modules-registry.js`) usa `moduleKey` + `roles: PAPEIS_FINANCEIRO`; as rotas passam por `pages/financeiro-layout.jsx`, que volta ao `/dashboard` sem acesso. O back responde 403 de qualquer forma.
- No admin, ligar financeiro sem CRM dá 400 e desligar o CRM com financeiro ligado dá 409; a mensagem do back aparece direto.

## Regras de dados

- Dinheiro é sempre **centavos inteiros** (`*Centavos`). O formulário guarda texto em reais e converte com `centavosDeReais` (≥ 0) ou `centavosComSinal` (saldo inicial de conta pode ser negativo). Exibe com `textoDeCentavos`.
- Datas de negócio são `AAAA-MM-DD` entre 2000-01-01 e 2100-12-31 (`dataValida`). O front não conhece o fuso do tenant: a data da baixa e da transferência fica em branco = "hoje no fuso do tenant", calculado pelo back.
- Parcelamento manda o **valor total** (o back põe os centavos que sobram na 1ª parcela); recorrência manda o valor **de cada ocorrência**.
- Edição de série manda `escopo: 'esta' | 'proximas'`. Com baixa ativa (`temBaixaAtiva`), valor e vencimento ficam travados; o 409 oferece "Ver baixas" para estornar antes.
- Baixa e transferência são idempotentes por `chave` (`novaChave`). A chave nasce quando o formulário abre, é reaproveitada no reenvio e trocada quando a `assinaturaDoPedido` muda. 201 e 200 são sucesso.
- Comprovante: `PUT` multipart (`api.upload(..., { method: 'PUT' })`). A URL assinada (5 min) é pedida no clique, depois de abrir a janela, e nunca é guardada.
- Toda escrita invalida `['financeiro']` (`useMutacaoFinanceira`), porque saldos, listas e fluxo dependem uns dos outros.

## Atualização de 20/12 (M7.1b)

- **Categoria obrigatória.** Sem opção "Sem categoria". A categoria com `exigeDetalhe` ("Outras receitas/despesas") pede `categoriaDetalhe` (até 120). O campo só aparece nela, e `categoriaDetalhe` nunca vai para categoria comum (o back dá 400). Na edição, só vai o que mudou (`corpoDaEdicao` com `categorias`). Exibição: `rotuloDaCategoria` ("Outras receitas: Doação"). Categoria `exigeDetalhe` não arquiva (sem botão).
- **Recorrência** não começa a mais de 1 mês no passado: o seletor usa `vencimentoMinimoDaRecorrencia` (dia do navegador); o back confere no fuso do tenant.
- **Atrasados** (`fluxo.atrasados`, nulo com conta): cartão de alerta na página do fluxo com link para `/financeiro/lancamentos?aba=&status=atrasado`.
- **Sessão de suporte:** o financeiro é pedido (`modulosSensiveis` no pedido) e concedido à parte pelo DONO. Sem a concessão, o menu e as rotas somem (`moduloSensivel` em `podeVer`; o back dá 403 `IMPERSONACAO_MODULO_NEGADO`). Com ela, só lê (a faixa mostra "financeiro: só leitura"). O front assume `user.impersonacao.modulosSensiveis` no `/auth/me`; sem o campo, trata como sem concessão.

## Telas

| Rota                                          | Página                                                  |
| --------------------------------------------- | ------------------------------------------------------- |
| `/financeiro/lancamentos?aba=&lancamento=:id` | Abas receber/pagar/lixeira; Sheet de detalhe            |
| `/financeiro/fluxo`                           | Gráfico + tabela por período; `previsto` nulo com conta |
| `/financeiro/contas`                          | Contas, arquivar/reativar e transferências              |
| `/financeiro/conciliacao?conta=&situacao=`    | Importar extrato (OFX/CSV) e conciliar linha a linha    |
| `/financeiro/categorias`                      | Receitas e despesas, padrão/arquivada                   |

Regras puras e testes: `lib/financeiro.js` e `lib/financeiro.test.js` (`node --test`). Ajudantes de formulário em `lib/formulario.js`; campos ligados por id em `components/campos.jsx`.

## M7.2: conciliação do extrato

- Página `conciliacao-page.jsx`, conta e situação na URL. Regras puras em `lib/conciliacao.js`.
- Importar: `POST /financeiro/extratos?contaId=` (a conta vai na **query**; o corpo é o arquivo no campo `arquivo`). Resposta `{importadas, jaImportadas, descartadas}`; reenviar não duplica.
- `valorCentavos` da linha tem **sinal**: positivo é entrada (lançamento a receber), negativo é saída (a pagar). `sugestoes` só vem nas pendentes (até 3 lançamentos e 3 baixas; valor exato, ±3 dias).
- Conciliar com lançamento cria a baixa com valor, data e conta da linha (sem juros/desconto) e exige a `forma`; com `baixaId` só liga. Nada é conciliado sozinho.
- Desconciliar **não estorna**: a baixa continua valendo. Estornar a baixa devolve a linha às pendentes sozinha. O 409 "a linha mudou" pede recarregar a lista (a mutação já invalida `['financeiro']`).
- "Escolher outro lançamento" filtra no cliente o que não é `quitado` (o back filtra um status por vez).

## M7.3: pagamentos dos clientes no financeiro da Matiz

Sem tela nova no front. O pagamento manual do MASTER (`POST /admin/tenants/:id/pagamentos`) lança sozinho, no tenant da plataforma, um lançamento a receber já quitado (`Assinatura — <cliente>`, categoria "Venda de serviço", baixa na conta "Recebimentos de clientes", que o DONO pode renomear). O DONO da plataforma o vê nas telas normais do financeiro; a resposta da rota do MASTER não mudou e a API não informa se o lançamento foi feito. Excluído, o lançamento não volta antes da purga de 30 dias. Exige CRM e Financeiro contratados no tenant da plataforma (pré-requisito de operação).

## Fora do escopo

M7.4 (regras de comissão) ainda não está no front.
