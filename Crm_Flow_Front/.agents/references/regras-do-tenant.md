# Regras do tenant (Negócio M8.1)

**Fora do ar desde 21/12/2026 (decisão do dono):** não há página de regras. Configurar por texto é o assistente dentro da tela que já existe (M8.2, ver [leads-and-fields.md](../skills/crm-module/references/leads-and-fields.md)). O módulo `src/modules/regras/` não tem rota nem menu: serve de base às regras sem lugar próprio. Usos: a comissão (M7.4), em `/financeiro/comissoes`, e o ciclo (M9.2) e o atraso (M9.4) das assinaturas, em `/assinaturas/regras`. Não religue `/regras`.

- **Em uso:** `api/`, `hooks/` (`useRegras(tipo)`), `LinhaDaRegra` (item da lista), `DadosDaRegraAtiva` (lê a versão que vale), `PreviaDialog` (`renderExemplo`) e `VersoesDialog` (`descrever`).

## Ciclo

Criar (rascunho, sem efeito) → prévia (`GET /regras/:id/previa`: texto, exemplo numérico, `previaHash`) → ativar (versão N+1, vale dali em diante) → editar só muda o rascunho → restaurar → arquivar.

## Regras do front

- Não há formulário genérico: cada tipo traz o seu, tipado, na tela do módulo dele. O rascunho guardado é o dado já validado pelo back.
- Tipo `sensivel` (mexe com dinheiro): ativar envia o `previaHash` da prévia que o DONO está vendo; a prévia nunca vem de cache (`gcTime: 0`). `REGRA_PREVIA_DESATUALIZADA` / `REGRA_CONFIRMACAO_OBRIGATORIA` recarregam a prévia e pedem nova confirmação.
- Restaurar: tipo comum vira versão nova ativa; `sensivel` só cria o rascunho e a página abre a prévia para confirmar.
- Erros por campo: `dados.<chave>` em `fields`; `REGRA_NOME_DUPLICADO` vai no campo nome.
- Escrever em `/regras` invalida tudo menos a prévia aberta: depois de ativar não há rascunho, e relê-la daria 409.
- Tipo com tela própria (comissão) tem formulário tipado e edita a partir dos `dados`; ver a skill [financeiro](../skills/financeiro/SKILL.md).
