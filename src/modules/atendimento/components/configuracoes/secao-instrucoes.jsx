/**
 * @file Aba "Sobre a empresa" das Configurações do Atendimento (CFG-04): o texto do dono, com contador
 * e exemplos clicáveis, o que o bot não pode prometer e as cidades atendidas. Só DONO com a flag `atendimento.ia`.
 */
import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent } from '@/components/loading-skeletons';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useInstrucoes } from '../../hooks/use-instrucoes';
import { TEXTOS_INSTRUCOES as T } from '../../lib/instrucoes-textos';
import { CidadesAtendidas } from './cidades-atendidas';
import { InstrucoesEsqueleto } from './esqueletos-das-secoes';
import { FormularioInstrucoes } from './formulario-instrucoes';
import { PromessasProibidas } from './promessas-proibidas';

export function SecaoInstrucoes() {
  const { user } = useAuth();
  const { data, isPending, error } = useInstrucoes();

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} />
    );
  } else if (data?.limite) {
    // Resposta fora do contrato não derruba os outros blocos da tela.
    conteudo = <FormularioInstrucoes inicial={data} />;
  }

  return (
    <div className="grid gap-8">
      <AsyncContent
        loading={isPending && !error}
        skeleton={<InstrucoesEsqueleto label={T.carregando} />}
      >
        {conteudo}
      </AsyncContent>
      <PromessasProibidas />
      <CidadesAtendidas />
    </div>
  );
}
