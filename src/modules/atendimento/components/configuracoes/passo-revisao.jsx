/**
 * @file Passo 4 do assistente de rotina: resumo simples (nome, quando usar, passos, o que o bot
 * pode fazer e o que acontece ao terminar) antes de salvar. O texto que o bot recebe, com os tokens
 * estimados, fica recolhido em "Ver detalhes técnicos".
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';

import { TEXTOS_INTERATIVAS as TI } from '../../lib/interativas-textos';
import { rotuloDaAutonomia } from '../../lib/rotinas';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { PreviaWhatsApp } from './previa-whatsapp';

/** Uma linha do resumo. */
function Item({ rotulo, children }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-3">
      <dt className="text-xs font-medium text-muted-foreground sm:pt-0.5">{rotulo}</dt>
      <dd className="min-w-0 text-sm wrap-anywhere whitespace-pre-wrap">{children}</dd>
    </div>
  );
}

/** Bloco de texto exatamente como o bot o recebe. */
function BlocoDaPrevia({ titulo, ajuda, texto, tokens }) {
  return (
    <section aria-label={titulo} className="grid gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-sm font-semibold">{titulo}</h4>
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
 *   valores: import('../../lib/rotinas').ValoresDaRotina,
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
  valores,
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
        <dl className="surface-subtle grid gap-3 p-3.5" data-resumo-da-rotina="">
          <Item rotulo={T.resumo.nome}>{valores.titulo.trim() || T.resumo.semTexto}</Item>
          <Item rotulo={T.resumo.quandoUsar}>{valores.quandoUsar.trim() || T.resumo.semTexto}</Item>
          <Item rotulo={T.resumo.passos}>{valores.passos.trim() || T.resumo.semTexto}</Item>
          <Item rotulo={T.resumo.acoes}>
            {data.ferramentas?.length > 0 ? (
              <ul className="grid gap-1 whitespace-normal">
                {data.ferramentas.map((item) => (
                  <li key={item.nome}>
                    {tituloDaAcao(item)}
                    <span className="text-muted-foreground">
                      {' '}
                      · {rotuloDaAutonomia(item.autonomiaEfetiva, item.nome)}
                    </span>
                    {!item.disponivel && (
                      <span className="block text-xs text-warning">{T.ferramentaIndisponivel}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              T.resumo.soConversa
            )}
          </Item>
          <Item rotulo={T.resumo.aoTerminar}>
            {T.aoTerminar[valores.aoTerminar]}
            {valores.quandoTermina.trim() && (
              <span className="block text-muted-foreground">{valores.quandoTermina.trim()}</span>
            )}
          </Item>
        </dl>
        {interativas.length > 0 && (
          <section aria-label={TI.previaTitulo} className="grid gap-2">
            <h4 className="text-sm font-semibold">{TI.previaTitulo}</h4>
            <p className="text-xs text-muted-foreground">{TI.previaAviso}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {interativas.map((item, indice) => (
                <PreviaWhatsApp indice={indice + 1} item={item} key={indice} />
              ))}
            </div>
          </section>
        )}
        {/* Na prévia pedida por botão, o texto técnico é o que se quer ver: nasce aberto. */}
        <details className="grid gap-4" open={compacta}>
          <summary className="w-fit cursor-pointer text-sm font-medium text-muted-foreground pointer-coarse:min-h-11">
            {T.detalhesTecnicos}
          </summary>
          <div className="grid gap-5 pt-3">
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
          </div>
        </details>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-1">
          <h4 className="text-sm font-semibold">
            {compacta ? T.previaAoVivoTitulo : T.revisarTitulo}
          </h4>
          <p className="text-sm text-muted-foreground">
            {compacta ? T.previaAoVivoIntro : T.revisarIntro}
          </p>
          {nova && !compacta && (
            <p className="text-xs text-muted-foreground">{T.nascerDesativada}</p>
          )}
          <Recolhivel aberto={Boolean(desatualizada && !isPending)}>
            <p className="text-xs text-warning" role="status">
              {T.previaDesatualizada}
            </p>
          </Recolhivel>
        </div>
        <Presenca visivel={Boolean(data && !isPending)} deslocar={false}>
          <Button onClick={onAtualizar} size="xs" type="button" variant="outline">
            {T.atualizarPrevia}
          </Button>
        </Presenca>
      </div>
      <TrocaDeConteudo chave={isPending ? 'carregando' : 'pronta'} deslocar={false}>
        {corpo}
      </TrocaDeConteudo>
    </div>
  );
}
