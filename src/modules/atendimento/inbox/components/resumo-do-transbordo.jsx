/**
 * @file Resumo para o atendente no topo da conversa (S1-D05, TRA-03): motivo do transbordo, resumo
 * (as últimas falas do cliente ou, a pedido, o da IA) e dados coletados. Só aparece com a conversa
 * aguardando a equipe.
 */
import { useId, useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { useResumirComIa, useResumoDoTransbordo } from '../hooks/use-resumo-do-transbordo';
import { avisoDosDados, inicioDoTransbordo, ORIGEM_IA, textoDoMotivo } from '../lib/resumo';
import { TEXTOS_RESUMO as T } from '../lib/resumo-textos';

/** @param {{ titulo: string, children: import('react').ReactNode }} props */
function Bloco({ titulo, children }) {
  return (
    <div className="grid gap-1">
      <h4 className="meta-label text-muted-foreground">{titulo}</h4>
      {children}
    </div>
  );
}

/** @param {{ dados: import('../api/resumo.api').ResumoDoTransbordo['dados'] }} props */
function DadosColetados({ dados }) {
  const aviso = avisoDosDados(dados);

  if (aviso) {
    return <p className="text-muted-foreground">{aviso}</p>;
  }

  return (
    <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
      {dados.itens.map((dado) => (
        <div key={dado.chave} className="flex min-w-0 gap-1.5">
          <dt className="shrink-0 text-muted-foreground">{dado.rotulo}:</dt>
          <dd className="min-w-0 wrap-anywhere tabular-nums">{dado.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * @param {{ resumo: any, resumir: ReturnType<typeof useResumirComIa> }} props
 */
function Conteudo({ resumo, resumir }) {
  const { transbordo, intencao, resumo: texto, podeResumirComIa, dados } = resumo;
  const daIa = texto.origem === ORIGEM_IA;
  // Pediu à IA e voltou a alternativa: barrada pelo teto ou com falha no provedor.
  const iaFalhou = resumir.isSuccess && !daIa;

  return (
    <>
      <Bloco titulo={T.motivo}>
        <p>{textoDoMotivo(transbordo)}</p>
        {T.intencoes[intencao] && (
          <p className="text-muted-foreground">
            {T.intencao}: {T.intencoes[intencao]}
          </p>
        )}
      </Bloco>
      <Bloco titulo={daIa ? T.conversa : T.ultimasFalas}>
        <TrocaDeConteudo chave={texto.origem}>
          {texto.linhas.length === 0 ? (
            <p className="text-muted-foreground">{T.semFalas}</p>
          ) : (
            <ul className="grid gap-0.5 wrap-anywhere">
              {texto.linhas.map((linha, indice) => (
                <li key={`${indice}-${linha}`}>{daIa ? linha : `“${linha}”`}</li>
              ))}
            </ul>
          )}
        </TrocaDeConteudo>
        <Recolhivel aberto={daIa}>
          <p className="text-2xs text-muted-foreground">{T.resumidoPorIa}</p>
        </Recolhivel>
        {iaFalhou && (
          <p className="flow-aparece text-muted-foreground" role="status">
            {T.iaIndisponivel}
          </p>
        )}
        {resumir.error && <ApiErrorAlert error={resumir.error} title={T.erroIa} />}
        {podeResumirComIa && (
          <Button
            className="w-fit"
            loading={resumir.isPending}
            loadingText={T.resumindo}
            onClick={() => resumir.mutate()}
            size="xs"
            type="button"
            variant="outline"
          >
            <Sparkles aria-hidden="true" data-icon="inline-start" />
            {T.resumirComIa}
          </Button>
        )}
      </Bloco>
      <Bloco titulo={T.dados}>
        <DadosColetados dados={dados} />
      </Bloco>
    </>
  );
}

/** @param {{ conversaId: string, desde: string, comRascunho: boolean }} props */
function Painel({ conversaId, desde, comRascunho }) {
  // Começa recolhido no celular (digitar e ler já disputam a tela) e com rascunho a decidir.
  const [aberto, setAberto] = useState(
    () => !comRascunho && window.matchMedia('(min-width: 768px)').matches,
  );
  const corpoId = useId();
  const tituloId = useId();
  const consulta = useResumoDoTransbordo(conversaId, desde);
  const resumir = useResumirComIa(conversaId, desde);
  const resumo = consulta.data;

  // O transbordo acabou entre o cabeçalho e esta leitura: nada a mostrar.
  if (resumo && !resumo.transbordo) {
    return null;
  }

  let conteudo;

  if (resumo) {
    conteudo = <Conteudo resumo={resumo} resumir={resumir} />;
  } else if (consulta.error) {
    conteudo = (
      <>
        <ApiErrorAlert error={consulta.error} title={T.erro} />
        <Button
          className="w-fit"
          onClick={() => void consulta.refetch()}
          size="xs"
          type="button"
          variant="outline"
        >
          {T.tentarDeNovo}
        </Button>
      </>
    );
  } else {
    conteudo = (
      <div aria-busy="true" className="grid gap-2" role="status">
        <span className="sr-only">{T.carregando}</span>
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    );
  }

  return (
    <section
      aria-labelledby={tituloId}
      className={cn(
        'flex flex-col border-b border-border px-3 py-2 sm:px-4',
        // Aberto, cede altura às outras partes, mas guarda um trecho legível.
        aberto ? 'min-h-32' : 'shrink-0',
      )}
      data-resumo-do-transbordo=""
    >
      <div className="surface-subtle flex min-h-0 flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-1.5">
          <TextoCortado as="h3" className="min-w-0 truncate text-xs font-semibold" id={tituloId}>
            {T.titulo}
            {!aberto && resumo && `: ${textoDoMotivo(resumo.transbordo)}`}
          </TextoCortado>
          <Button
            aria-controls={corpoId}
            aria-expanded={aberto}
            aria-label={aberto ? T.ocultar : T.mostrar}
            onClick={() => setAberto((atual) => !atual)}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <ChevronDown
              aria-hidden="true"
              className={cn('transition-transform', aberto && 'rotate-180')}
            />
          </Button>
        </div>
        <div
          className="flow-aparece relative grid max-h-[30dvh] min-h-0 gap-3 overflow-y-auto overscroll-contain px-3 pb-3 text-xs"
          // Ao deixar de estar `hidden`, a entrada roda de novo. Sem animar altura: o corpo divide a
          // coluna com a conversa.
          hidden={!aberto}
          id={corpoId}
          // Rolável: precisa receber o foco para rolar pelo teclado.
          tabIndex={0}
        >
          <TrocaDeConteudo
            chave={resumo ? 'pronto' : consulta.error ? 'erro' : 'carregando'}
            className="grid gap-3"
            deslocar={false}
          >
            {conteudo}
          </TrocaDeConteudo>
        </div>
      </div>
    </section>
  );
}

/**
 * `key` pelo transbordo: um novo reabre o painel e zera o pedido à IA.
 *
 * @param {{ conversa: import('../api/inbox.api').Conversa }} props
 */
export function ResumoDoTransbordo({ conversa }) {
  const desde = inicioDoTransbordo(conversa);

  return desde ? (
    <Painel
      key={desde}
      comRascunho={Boolean(conversa.rascunhoPendenteId)}
      conversaId={conversa.id}
      desde={desde}
    />
  ) : null;
}
