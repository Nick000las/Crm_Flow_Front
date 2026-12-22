# Assinaturas (M9.1)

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
- **Ainda não existe:** assinatura, cobrança e contagem de usos do cupom. Não mostre "usos restantes".
