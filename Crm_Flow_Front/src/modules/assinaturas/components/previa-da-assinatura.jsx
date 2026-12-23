/**
 * @file Prévia de contratar ou trocar (M9.2): como a assinatura vai ficar, o que é cobrado hoje e a
 * próxima cobrança. Os números vêm do back, da mesma conta que a gravação faz.
 */
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { rotuloDoCiclo, textoDosAddons, textoDoValor } from '../lib/ciclo';
import { textoDoRateio } from '../lib/contratacao';
import { ContaDaCobranca } from './conta-da-cobranca';
import { Dados } from './dados';

function quandoVale({ efeito, valeEm }) {
  return efeito === 'imediato'
    ? `Agora (${formatarDia(valeEm)})`
    : `Na renovação, em ${formatarDia(valeEm)}`;
}

export function Secao({ titulo, children }) {
  return (
    <section className="grid gap-2 rounded-xl border border-border p-4">
      <h3 className="text-sm font-semibold">{titulo}</h3>
      {children}
    </section>
  );
}

/** @param {{ previa: any }} props `efeito` só vem na troca; `trialAte`, só na contratação */
export function PreviaDaAssinatura({ previa }) {
  const { plano, ciclo, addons, trialAte, efeito, rateioCentavos, cobrancas, proximaCobranca } =
    previa;

  return (
    <div className="grid gap-3">
      <Secao titulo="Como vai ficar">
        <Dados
          itens={[
            ['Plano', plano.nome],
            ['Ciclo', rotuloDoCiclo(ciclo)],
            ['Add-ons', textoDosAddons(addons)],
            ['Valor, sem cupom', textoDoValor(previa)],
            efeito && ['Quando vale', quandoVale(previa)],
            trialAte && ['Teste grátis', `Até ${formatarDia(trialAte)}`],
          ]}
        />
        {efeito === 'imediato' && (
          <p className="text-sm text-muted-foreground">{textoDoRateio(rateioCentavos)}</p>
        )}
      </Secao>
      {cobrancas.length > 0 ? (
        cobrancas.map((cobranca, indice) => (
          <Secao key={indice} titulo="Cobrança de hoje">
            <ContaDaCobranca cobranca={cobranca} />
          </Secao>
        ))
      ) : (
        <p className="text-sm text-muted-foreground">Nenhuma cobrança hoje.</p>
      )}
      {proximaCobranca && (
        <Secao titulo="Próxima cobrança">
          <ContaDaCobranca cobranca={proximaCobranca} />
        </Secao>
      )}
    </div>
  );
}
