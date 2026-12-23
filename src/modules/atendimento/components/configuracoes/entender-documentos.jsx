/**
 * @file Bloco "Entender documentos" da seção Bot (S3-F04): liga ou desliga a leitura dos PDFs do
 * cliente (padrão desligado).
 */
import { FileText } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Skeleton } from '@/components/ui/skeleton';

import {
  useEntenderDocumentos,
  useSalvarEntenderDocumentos,
} from '../../hooks/use-entender-documentos';
import { TEXTOS_ENTENDER_DOCUMENTOS as T } from '../../lib/entender-imagens-textos';
import { CartaoDaLeitura } from './cartao-da-leitura';

/** @param {{ config: import('../../api/entender-documentos.api').EntenderDocumentos }} props */
function CartaoDaChave({ config }) {
  return (
    <CartaoDaLeitura
      config={config}
      data-entender-documentos=""
      gravar={useSalvarEntenderDocumentos()}
      icon={FileText}
      situacao={{
        estado: config.ligado ? 'ligado' : 'desligado',
        texto: config.ligado ? T.estadoLigado : T.estadoDesligado,
      }}
      textos={T}
    />
  );
}

/** Lê a chave do tenant (só DONO) e mostra o cartão; erro e carregamento têm estado próprio. */
export function EntenderDocumentos() {
  const { data, isPending, error } = useEntenderDocumentos();

  if (error) {
    return <ApiErrorAlert error={error} />;
  }

  if (isPending) {
    return (
      <div aria-busy="true" role="status">
        <span className="sr-only">{T.carregando}</span>
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  // Resposta fora do contrato (back antigo): sem a chave, melhor nada do que uma tela quebrada.
  if (typeof data?.ligado !== 'boolean' || !data.limites) {
    return null;
  }

  return <CartaoDaChave config={data} />;
}
