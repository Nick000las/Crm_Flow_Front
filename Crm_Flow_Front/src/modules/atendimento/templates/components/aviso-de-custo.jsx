/**
 * @file Aviso de custo por categoria (S1-F05): mostra a categoria do template antes do envio e que
 * marketing custa cerca de 9 vezes a utilidade.
 */
import { CircleDollarSign } from 'lucide-react';

import { Alert } from '@/components/ui/alert';

import { CATEGORIAS_DO_TEMPLATE } from '../constants';
import { TEXTOS_TEMPLATES as T } from '../lib/templates-textos';

const MARKETING = 'marketing';

/** @param {{ categoria: string }} props */
export function AvisoDeCusto({ categoria }) {
  const rotulo =
    CATEGORIAS_DO_TEMPLATE.find((opcao) => opcao.valor === categoria)?.rotulo ?? categoria;
  const marketing = categoria === MARKETING;

  return (
    <Alert data-aviso-de-custo="" icon={CircleDollarSign} variant={marketing ? 'warning' : 'info'}>
      <div className="grid gap-0.5 text-foreground">
        <p className="font-medium">{T.categoriaDoTemplate(rotulo)}</p>
        <p className="leading-relaxed text-muted-foreground">
          {marketing ? T.custoMarketing : T.custoUtilidade}
        </p>
      </div>
    </Alert>
  );
}
