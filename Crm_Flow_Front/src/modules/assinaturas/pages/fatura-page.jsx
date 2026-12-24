/**
 * @file A fatura de uma cobrança, vista pela Matiz (M9.5): a mesma que o cliente vê na conta dele.
 */
import { useParams } from 'react-router-dom';

import { PaginaDaFatura } from '../components/fatura';
import { useFatura } from '../hooks/use-assinaturas';
import { rotaDaAssinatura, ROTAS_ASSINATURAS } from '../lib/assinaturas';

export default function FaturaPage() {
  const { assinaturaId, cobrancaId } = useParams();
  const consulta = useFatura(assinaturaId, cobrancaId);

  return (
    <PaginaDaFatura
      consulta={consulta}
      trilha={[
        { label: 'Assinaturas', to: ROTAS_ASSINATURAS.ASSINATURAS },
        { label: consulta.data?.cliente.nome ?? 'Assinatura', to: rotaDaAssinatura(assinaturaId) },
      ]}
    />
  );
}
