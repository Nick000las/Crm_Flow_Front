/**
 * @file Passo 4 do assistente de rotina: prévia do que o bot recebe (lista curta e detalhe, com
 * tokens estimados) e das ferramentas com a autonomia que vale na prática, antes de salvar.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';

import { TEXTOS_INTERATIVAS as TI } from '../../lib/interativas-textos';
import { rotuloDaAutonomia } from '../../lib/rotinas';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { PreviaWhatsApp } from './previa-whatsapp';

/** Bloco de texto exatamente como o bot o recebe. */
function BlocoDaPrevia({ titulo, ajuda, texto, tokens }) {
  return (
    <section aria-label={titulo} className="grid gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-sm font-semibold tracking-tight">{titulo}</h4>
        <span className="text-xs text-muted-foreground tabular-nums">{T.tokens(tokens)}</span>
      </div>
      <p className="text-xs text-muted-foreground">{ajuda}</p>
      <pre className="surface-subtle max-h-64 overflow-auto p-3.5 font-sans text-sm break-words whitespace-pre-wrap">
        {texto}
      </pre>
    </section>
  );
}

/**
 * @param {{
 *   previa: { data?: any, isPending: boolean, error: unknown },
 *   interativas?: import('../../lib/interativas').InterativaDoFormulario[],
 *   nova: boolean,
 *   onAtualizar: () => void,
 *   compacta?: boolean,
 *   desatualizada?: boolean,
 *   titulos?: { nome: string, titulo?: string }[],
 * }} props `titulos`: o catálogo, para mostrar o nome da ação e não o código. `compacta`: a prévia ao vivo dos passos anteriores (S2-A14), sem o texto de revisão final.
 */
export function PassoRevisao({
  previa,
  nova,
  onAtualizar,
  interativas = [],
  compacta = false,
  desatualizada = false,
  titulos = [],
}) {
  const { data, isPending, error } = previa;
  const tituloDaAcao = ({ nome }) => titulos.find((item) => item.nome === nome)?.titulo ?? nome;
  let corpo;

  if (error) {
    corpo = (
      <div className="grid gap-2">
        <ApiErrorAlert error={error} title={T.previaErro} />
        <Button className="w-fit" onClick={onAtualizar} size="sm" type="button" variant="outline">
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (isPending || !data) {
    corpo = <LoadingState label={T.previaCarregando} />;
  } else {
    corpo = (
      <div className="grid gap-5">
        <BlocoDaPrevia
          ajuda={T.previaListaAjuda}
          texto={data.lista}
          titulo={T.previaListaTitulo}
          tokens={data.tokensEstimados?.lista ?? 0}
        />
        <BlocoDaPrevia
          ajuda={T.previaDetalheAjuda}
          texto={data.detalhe}
          titulo={T.previaDetalheTitulo}
          tokens={data.tokensEstimados?.detalhe ?? 0}
        />
        {interativas.length > 0 && (
          <section aria-label={TI.previaTitulo} className="grid gap-2">
            <h4 className="text-sm font-semibold tracking-tight">{TI.previaTitulo}</h4>
            <p className="text-xs text-muted-foreground">{TI.previaAviso}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {interativas.map((item, indice) => (
                <PreviaWhatsApp indice={indice + 1} item={item} key={indice} />
              ))}
            </div>
          </section>
        )}
        {data.ferramentas?.length > 0 && (
          <section aria-label={T.ferramentasDaPrevia} className="grid gap-1.5">
            <h4 className="text-sm font-semibold tracking-tight">{T.ferramentasDaPrevia}</h4>
            <ul className="grid gap-1 text-sm">
              {data.ferramentas.map((item) => (
                <li className="grid gap-0.5" key={item.nome}>
                  <span className="font-medium">{tituloDaAcao(item)}</span>
                  <span className="text-xs text-muted-foreground">
                    {T.autonomiaDaRotina}: {rotuloDaAutonomia(item.autonomiaNaRotina)} ·{' '}
                    {T.autonomiaNaPratica(rotuloDaAutonomia(item.autonomiaEfetiva))}
                  </span>
                  {!item.disponivel && (
                    <span className="text-xs text-warning">{T.ferramentaIndisponivel}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-1">
          <h4 className="text-sm font-semibold tracking-tight">
            {compacta ? T.previaAoVivoTitulo : T.revisarTitulo}
          </h4>
          <p className="text-sm text-muted-foreground">
            {compacta ? T.previaAoVivoIntro : T.revisarIntro}
          </p>
          {nova && !compacta && (
            <p className="text-xs text-muted-foreground">{T.nascerDesativada}</p>
          )}
          {desatualizada && !isPending && (
            <p className="text-xs text-warning" role="status">
              {T.previaDesatualizada}
            </p>
          )}
        </div>
        {data && !isPending && (
          <Button onClick={onAtualizar} size="xs" type="button" variant="outline">
            {T.atualizarPrevia}
          </Button>
        )}
      </div>
      {corpo}
    </div>
  );
}
