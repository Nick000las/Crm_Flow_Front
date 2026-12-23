/**
 * @file Bloco "Entender imagens" da seção Bot: liga ou desliga a leitura das fotos do cliente
 * (padrão desligado), com o custo e a privacidade explicados por extenso. O cartão é o
 * mesmo dos documentos (`cartao-da-leitura.jsx`).
 */
import { ImageIcon } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Skeleton } from '@/components/ui/skeleton';

import { useEntenderImagens, useSalvarEntenderImagens } from '../../hooks/use-entender-imagens';
import { estadoDaChave } from '../../lib/entender-imagens';
import { TEXTOS_ENTENDER_IMAGENS as T } from '../../lib/entender-imagens-textos';
import { CartaoDaLeitura } from './cartao-da-leitura';

/** @param {{ config: import('../../api/entender-imagens.api').EntenderImagens }} props */
function CartaoDaChave({ config }) {
  return (
    <CartaoDaLeitura
      config={config}
      data-entender-imagens=""
      gravar={useSalvarEntenderImagens()}
      icon={ImageIcon}
      situacao={estadoDaChave(config)}
      textos={T}
    />
  );
}

/** Lê a chave do tenant (só DONO) e mostra o cartão; erro e carregamento têm estado próprio. */
export function EntenderImagens() {
  const { data, isPending, error } = useEntenderImagens();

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
