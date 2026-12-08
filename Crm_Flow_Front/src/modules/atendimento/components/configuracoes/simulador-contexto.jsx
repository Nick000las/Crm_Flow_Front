/**
 * @file Painel lateral do simulador (S1-G06): o catálogo que vai no teste e o gasto de IA do mês.
 */
import { Link } from 'react-router-dom';

import { Card } from '@/components/ui/card';
import { textoDeCentavos } from '@/lib/dinheiro';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { useUsoIa } from '../../hooks/use-uso-ia';
import { TEXTOS_SIMULADOR as T } from '../../lib/simulador-textos';
import { motivoDoBloqueio, textoDoTeto } from '../../lib/uso-ia';

function textoDoCatalogo({ disponivel, carregando, erro, truncado, itens }) {
  if (!disponivel) {
    return T.catalogo.indisponivel;
  }

  if (carregando) {
    return T.catalogo.carregando;
  }

  if (erro) {
    return T.catalogo.erro;
  }

  if (itens.length === 0) {
    return T.catalogo.vazio;
  }

  return truncado ? T.catalogo.truncado(itens.length) : T.catalogo.enviando(itens.length);
}

function UsoDoMes() {
  const { data, isError } = useUsoIa(null);

  if (!data) {
    return (
      <p className="text-xs text-muted-foreground">{isError ? T.uso.erro : T.uso.carregando}</p>
    );
  }

  const bloqueio = motivoDoBloqueio(data);

  return (
    <>
      <dl className="grid gap-1 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">{T.uso.mes}</dt>
          <dd className="font-medium tabular-nums">{textoDeCentavos(data.totalCentavos)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">{T.uso.teto}</dt>
          <dd className="tabular-nums">{textoDoTeto(data)}</dd>
        </div>
      </dl>
      {bloqueio && <p className="text-xs font-medium">{bloqueio}</p>}
    </>
  );
}

/** @param {{ catalogo: ReturnType<typeof import('../../hooks/use-simulador').useCatalogoDoSimulador> }} props */
export function SimuladorContexto({ catalogo }) {
  return (
    <div className="grid content-start gap-4">
      <Card as="section" className="grid gap-2 p-5" layout="plain">
        <h3 className="eyebrow">{T.catalogo.titulo}</h3>
        <p className="text-xs leading-relaxed text-muted-foreground" role="status">
          {textoDoCatalogo(catalogo)}
        </p>
      </Card>

      <Card as="section" className="grid gap-3 p-5" layout="plain">
        <h3 className="eyebrow">{T.uso.titulo}</h3>
        <UsoDoMes />
        <p className="text-xs leading-relaxed text-muted-foreground">{T.uso.ajuda}</p>
        <Link
          className="flex min-h-6 items-center text-xs font-medium text-primary underline underline-offset-4"
          to={ROTAS_ATENDIMENTO.USO_IA}
        >
          {T.uso.detalhes}
        </Link>
      </Card>
    </div>
  );
}
