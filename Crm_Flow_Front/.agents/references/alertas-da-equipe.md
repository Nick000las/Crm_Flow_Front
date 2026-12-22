# Alertas da equipe (M8.3)

Avisos internos (nunca para o contato). Contrato: seção M8.3 do handoff do front M8, no repositório do back.

- **Tela (`/alertas`, só DONO):** `src/modules/alertas/`, montada por `GET /alertas`: `tipos` diz os
  campos do formulário. A sessão de suporte só lê.
- **Canais:** `canais` é o que vale; `canaisEscolhidos: null` segue a prioridade, e `canais: null` no
  PUT volta a isso. O PUT leva só o que mudou, sem `tipo`.
- **Alerta padrão:** só desliga, não tem excluir. `ALERTA_LIMITE`, `ALERTA_PADRAO` e 404 releem a lista.
- **Assistente:** o mesmo `AssistenteCard` dos lembretes, com o alvo `core.alertas` (`modulo: null`).
- **Resumo diário:** `ResumoDiarioSection` em Minha conta (DONO e OPERADOR, fora do suporte).
- **Sino:** `alerta.<tipo>` abre `dados.rota`; o ícone muda só pela prioridade. As rotas `/`, `/crm`,
  `/atendimento`, `/atendimento/canais` e `/financeiro` são usadas pelo back: não renomeie sem avisar.
