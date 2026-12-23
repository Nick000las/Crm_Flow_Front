/**
 * @file Edição rápida da pessoa dentro do painel da conversa (S2-E03): nome, telefone e e-mail,
 * sem sair da conversa. Reaproveita o `LeadForm`, o contexto do formulário e a mutação da ficha
 * do CRM (mesma validação, mesmas regras, mesmo payload e a mesma trava de versão), como o
 * painel do negócio. Montado só com a edição aberta: cada abertura parte dos dados atuais.
 */
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { LeadForm } from '@/modules/crm/components/lead-form';
import { useContextoDoForm } from '@/modules/crm/hooks/use-contexto-do-form';
import { useLead } from '@/modules/crm/hooks/use-lead';
import { useAtualizarLead } from '@/modules/crm/hooks/use-lead-mutations';
import { useUsuarios } from '@/modules/crm/hooks/use-usuarios';
import { montarPayloadEdicao, payloadVazio, versaoDoLead } from '@/modules/crm/lib/form-lead';
import { versaoDoConflito } from '@/modules/crm/lib/oportunidades';
import { camposDaEdicaoRapida } from '@/modules/crm/lib/painel-negocio';
import { toApiError } from '@/services/api';

import { TEXTOS_PAINEL as T } from '../lib/painel-da-conversa-textos';
import { inboxKeys } from '../query-keys';

/**
 * @param {{
 *   pessoa: import('@/modules/crm/types').Lead,
 *   conversaId: string,
 *   veioDaLeitura: boolean,
 *   onFechar: () => void,
 *   onSalvo: (aviso: string) => void,
 * }} props
 */
function Formulario({ pessoa, conversaId, veioDaLeitura, onFechar, onSalvo }) {
  const queryClient = useQueryClient();
  const { usuarios } = useUsuarios();
  const { campos, iniciais, avaliarRegras, esperando } = useContextoDoForm({
    criando: false,
    lead: pessoa,
  });
  const atualizar = useAtualizarLead(pessoa.id);
  // Com tudo em cache, quem entra é a troca do bloco.
  const [veioDoCarregamento] = useState(esperando);

  if (esperando) {
    return <LoadingState inline label={T.pessoa.carregandoCampos} />;
  }

  const rapidos = camposDaEdicaoRapida(campos);

  async function salvar(valores) {
    const payload = montarPayloadEdicao(rapidos, iniciais, valores);

    if (!payloadVazio(payload)) {
      try {
        await atualizar.mutateAsync({ ...payload, expectedUpdatedAt: versaoDoLead(pessoa) });
      } catch (error) {
        if (versaoDoConflito(toApiError(error))) {
          await atualizar.reset();
          onSalvo(T.pessoa.conflito);
        }

        throw error;
      }

      // O nome e o telefone da conversa vêm do inbox: relê para o cabeçalho acompanhar.
      await queryClient.invalidateQueries({ queryKey: inboxKeys.conversa(conversaId) });
      await queryClient.invalidateQueries({ queryKey: inboxKeys.listas() });
    }

    onSalvo(payloadVazio(payload) ? '' : T.pessoa.salva);
    onFechar();
  }

  return (
    <div
      className={
        veioDoCarregamento || veioDaLeitura
          ? 'flow-aparece overflow-hidden rounded-lg border border-border'
          : 'overflow-hidden rounded-lg border border-border'
      }
    >
      <LeadForm
        avaliarRegras={avaliarRegras}
        campos={rapidos}
        enviando={atualizar.isPending}
        iniciais={iniciais}
        leadId={pessoa.id}
        modo="editar"
        onCancelar={onFechar}
        onSalvar={salvar}
        usuarios={usuarios}
      />
    </div>
  );
}

/**
 * @param {{
 *   pessoaId: string,
 *   conversaId: string,
 *   onFechar: () => void,
 *   onSalvo: (aviso: string) => void,
 * }} props
 */
export function EdicaoDaPessoa({ pessoaId, conversaId, onFechar, onSalvo }) {
  const lead = useLead(pessoaId);
  const [veioDaLeitura] = useState(lead.isPending);

  if (lead.isPending) {
    return <LoadingState inline label={T.pessoa.carregandoCampos} />;
  }

  if (lead.error) {
    return <ApiErrorAlert error={lead.error} title={T.pessoa.erroAoCarregar} />;
  }

  return (
    <Formulario
      conversaId={conversaId}
      onFechar={onFechar}
      onSalvo={onSalvo}
      pessoa={lead.data}
      veioDaLeitura={veioDaLeitura}
    />
  );
}
