# Assinaturas (M9.1 e M9.2)

Uso interno da Matiz: como ela cobra as empresas da plataforma. Contrato: handoff do front M9, no
repositório do back. Código em `src/modules/assinaturas/`.

- **Acesso:** `PORTAO_ASSINATURAS` (módulo contratado, DONO ou OPERADOR). Botões seguem `permissoes` de
  `GET /assinaturas/opcoes`, por `useOpcoes().permissoes`, que também trava a sessão de suporte (o back
  responde com o papel do DONO, mas ela só lê). Não compare o papel na tela.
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
- **Prévia:** contratar e trocar usam `FormularioComPrevia`, que confirma com o mesmo corpo da prévia.
- **Troca:** `lerTroca` manda só o que mudou. `planoId` adota a versão atual, então "manter o plano" não o
  envia; `addons` é a lista inteira.
- **Datas:** `renovaEm` e `periodoFim` são o primeiro dia do período seguinte; `textoDoPeriodo` mostra a
  véspera.
- **Cancelar:** sem `quando`, vale a regra. Retomar e tirar cupom pedem confirmação.
- **Regra `assinaturas.ciclo`:** em `/assinaturas/regras`, só DONO, sobre `src/modules/regras/`
  ([regras-do-tenant.md](regras-do-tenant.md)). Não há tela geral `/regras`. O padrão sem regra
  (`REGRA_PADRAO`) copia o do back.
- **Ainda não existe:** envio e recebimento da cobrança (M9.3). Não escreva "pagar" nem "pago"; o estado
  `quitada` é "Sem valor a cobrar".
