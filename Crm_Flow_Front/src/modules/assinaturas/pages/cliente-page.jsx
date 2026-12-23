/**
 * @file Ficha de um cliente das assinaturas (`/assinaturas/clientes/:clienteId`, M9.1): a situação da
 * empresa, a assinatura (M9.2), como é cobrado (M9.3) e os dados fiscais.
 */
import { useState } from 'react';
import { SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { formatarMomento } from '@/lib/status-plataforma';
import { toApiError } from '@/services/api-error';

import { AssinaturaDoCliente } from '../components/assinatura-do-cliente';
import { CobrancaDoCliente } from '../components/cobranca-do-cliente';
import { FichaFiscal } from '../components/ficha-fiscal';
import { SeloDaEmpresa } from '../components/selo-da-empresa';
import { useCliente, useOpcoes } from '../hooks/use-assinaturas';
import { ROTAS_ASSINATURAS } from '../lib/assinaturas';

const TRILHA = [{ label: 'Clientes', to: ROTAS_ASSINATURAS.CLIENTES }];
const NAO_ENCONTRADO = 404;

function Conteudo({ consulta, clienteId, onAviso }) {
  const opcoes = useOpcoes();
  const { data: cliente, error } = consulta;

  if (error && toApiError(error).status === NAO_ENCONTRADO) {
    return (
      <EmptyState
        action={
          <Link className={buttonVariants({ variant: 'outline' })} to={ROTAS_ASSINATURAS.CLIENTES}>
            Voltar para a lista
          </Link>
        }
        description="Ele pode ter sido removido."
        icon={SearchX}
        title="Cliente não encontrado"
      />
    );
  }

  // As opções dizem se a pessoa edita: sem elas, a ficha nasceria travada.
  if (consulta.isPending || opcoes.isPending) {
    return <FormSkeleton fields={8} label="Carregando a ficha…" />;
  }

  if (!cliente) {
    return <ApiErrorAlert error={error} title="Não foi possível carregar o cliente" />;
  }

  const { empresa, faltando } = cliente;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <SeloDaEmpresa empresa={empresa} />
        {faltando.length > 0 ? (
          <Badge variant="warning">Dados incompletos</Badge>
        ) : (
          <Badge variant="success">Completo</Badge>
        )}
        {empresa?.status === 'trial' && empresa.trialAte && (
          <span>Avaliação até {formatarMomento(empresa.trialAte)}</span>
        )}
      </div>
      <ApiErrorAlert error={opcoes.error} title="Não foi possível conferir a sua permissão" />
      <AssinaturaDoCliente cliente={cliente} podeContratar={opcoes.permissoes.editarAssinatura} />
      <CobrancaDoCliente cliente={cliente} onAviso={onAviso} />
      <FichaFiscal
        cliente={cliente}
        key={clienteId}
        onSalvo={() => onAviso('Dados salvos.')}
        podeEditar={opcoes.permissoes.editarCliente}
      />
    </div>
  );
}

export default function ClientePage() {
  const { clienteId } = useParams();
  const consulta = useCliente(clienteId);
  const [aviso, setAviso] = useState(null);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <PageHeader
        description="O nome é o da empresa na plataforma e não muda aqui."
        title={consulta.data?.nome ?? 'Cliente'}
        trail={TRILHA}
      />
      <Conteudo clienteId={clienteId} consulta={consulta} onAviso={setAviso} />
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </div>
  );
}
