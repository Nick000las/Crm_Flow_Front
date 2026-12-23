/**
 * @file Etiquetas da conversa aberta (S2-A07, INB-20): na conversa, só os selos já postos; no
 * painel, o "x" para tirar e o botão "Etiqueta" com um combobox acessível por teclado (setas,
 * Enter, Esc) das etiquetas ativas. Só DONO e OPERADOR mudam; o back confere de novo.
 */
import { useId, useState } from 'react';
import { Plus, Tags } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ItemPresente, PresencaDeItens } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { TextoCortado } from '@/components/texto-cortado';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { LIMITES_DAS_ETIQUETAS } from '../constants';
import { useEtiquetas, useEtiquetasDaConversa } from '../hooks/use-etiquetas';
import {
  cabeMaisEtiqueta,
  classesDaCor,
  motivoSemOpcoes,
  moverDestaque,
  opcoesParaEtiquetar,
  podeEtiquetar,
  podeGerenciarEtiquetas,
} from '../lib/etiquetas';
import { TEXTOS_ETIQUETAS as T } from '../lib/etiquetas-textos';
import { EtiquetaChip } from './etiqueta-chip';

const SEM_DESTAQUE = -1;

/** @param {{ motivo: string, gerencia: boolean }} props */
function SemOpcoes({ motivo, gerencia }) {
  if (motivo === 'catalogo_vazio') {
    return (
      <div className="grid gap-1.5 px-1 py-2 text-xs text-muted-foreground">
        <p>{T.semEtiquetasNoCatalogo}</p>
        {gerencia && (
          <>
            <p>{T.semEtiquetasNoCatalogoDono}</p>
            <Link
              className="font-medium text-primary underline-offset-4 hover:underline"
              to={ROTAS_ATENDIMENTO.ETIQUETAS}
            >
              {T.abrirCatalogo}
            </Link>
          </>
        )}
      </div>
    );
  }

  return (
    <p className="px-1 py-2 text-xs text-muted-foreground" role="status">
      {motivo === 'todas_postas' ? T.todasJaPostas : T.nenhumaEncontrada}
    </p>
  );
}

/**
 * O combobox: campo de busca + lista. Setas movem o destaque (`aria-activedescendant`, o foco
 * fica no campo), Enter escolhe e Esc fecha o popover.
 *
 * @param {{ postas: object[], onEscolher: (etiqueta: object) => void, gerencia: boolean }} props
 */
function Combobox({ postas, onEscolher, gerencia }) {
  const idBase = useId();
  const listaId = `${idBase}-lista`;
  const [busca, setBusca] = useState('');
  const [destaque, setDestaque] = useState(SEM_DESTAQUE);
  const { data, error, isPending, refetch } = useEtiquetas();
  const [veioDoEsqueleto] = useState(isPending);
  const catalogo = data?.itens ?? [];
  const opcoes = opcoesParaEtiquetar(catalogo, postas, busca);
  const motivo = motivoSemOpcoes(catalogo, postas, opcoes.length);
  const opcaoId = (indice) => `${idBase}-opcao-${indice}`;

  function aoTeclar(evento) {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();

      setDestaque(
        moverDestaque(destaque, opcoes.length, evento.key === 'ArrowDown' ? 'baixo' : 'cima'),
      );
    } else if (evento.key === 'Home' || evento.key === 'End') {
      evento.preventDefault();

      setDestaque(
        opcoes.length === 0 ? SEM_DESTAQUE : evento.key === 'Home' ? 0 : opcoes.length - 1,
      );
    } else if (evento.key === 'Enter') {
      evento.preventDefault();

      const escolhida = opcoes[destaque === SEM_DESTAQUE ? 0 : destaque];

      // Enter sem destaque pega a primeira opção (a busca já filtrou).
      if (escolhida) {
        onEscolher(escolhida);
      }
    }
  }

  if (isPending) {
    return (
      <div aria-busy="true" className="grid gap-2" role="status">
        <span className="sr-only">{T.carregandoOpcoes}</span>
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-6 w-2/3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flow-aparece grid gap-2 text-xs" role="alert">
        <p className="text-muted-foreground">{T.erroOpcoes}</p>
        <Button onClick={() => void refetch()} size="xs" type="button" variant="outline">
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  }

  return (
    <div className={cn('grid gap-1.5', veioDoEsqueleto && 'flow-aparece')}>
      <Input
        aria-activedescendant={destaque >= 0 ? opcaoId(destaque) : undefined}
        aria-autocomplete="list"
        aria-controls={listaId}
        aria-expanded="true"
        aria-label={T.buscar}
        autoComplete="off"
        autoFocus
        maxLength={LIMITES_DAS_ETIQUETAS.NOME_MAXIMO}
        onChange={(evento) => {
          setBusca(evento.target.value);
          setDestaque(SEM_DESTAQUE);
        }}
        onKeyDown={aoTeclar}
        placeholder={T.buscarPlaceholder}
        role="combobox"
        value={busca}
      />
      {motivo ? (
        <SemOpcoes gerencia={gerencia} motivo={motivo} />
      ) : (
        <ul
          aria-label={T.opcoes}
          className="grid max-h-56 gap-0.5 overflow-y-auto"
          id={listaId}
          role="listbox"
        >
          {opcoes.map((etiqueta, indice) => (
            <li
              key={etiqueta.id}
              aria-selected={indice === destaque}
              className={cn(
                'min-w-0 flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm',
                indice === destaque ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60',
              )}
              data-etiqueta-id={etiqueta.id}
              id={opcaoId(indice)}
              onClick={() => onEscolher(etiqueta)}
              onMouseEnter={() => setDestaque(indice)}
              role="option"
            >
              <span
                aria-hidden="true"
                className={cn('size-2.5 shrink-0 rounded-full', classesDaCor(etiqueta.cor).ponto)}
              />
              <TextoCortado className="truncate">{etiqueta.nome}</TextoCortado>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Faixa de etiquetas sob o cabeçalho da conversa.
 *
 * Com `noPainel`, a mesma edição dentro do painel lateral (S2-E03): sem a borda e o respiro da faixa.
 *
 * @param {{ conversa: import('../api/inbox.api').Conversa & { etiquetas?: object[] },
 *   noPainel?: boolean }} props
 */
export function EtiquetasDaConversa({ conversa, noPainel = false }) {
  const { user } = useAuth();
  const [aberto, setAberto] = useState(false);
  const [aviso, setAviso] = useState('');
  const { por, tirar } = useEtiquetasDaConversa(conversa.id);
  const postas = conversa.etiquetas ?? [];
  const edita = podeEtiquetar(user?.role);
  const gerencia = podeGerenciarEtiquetas(user?.role);
  const cabeMais = cabeMaisEtiqueta(postas);

  // Na conversa só aparecem as etiquetas já postas; pôr e tirar é no painel.
  const muda = noPainel && edita;

  // Na conversa, a faixa abre e fecha com a primeira e a última etiqueta.
  if (noPainel && !muda && postas.length === 0) {
    return null;
  }

  function escolher(etiqueta) {
    setAberto(false);

    por.mutate(etiqueta, {
      onSuccess: () => setAviso(T.postada(etiqueta.nome)),
      onError: (erro) => setAviso(erro?.message || T.erroAoPor),
    });
  }

  function tirarDaConversa(etiqueta) {
    tirar.mutate(etiqueta, {
      onSuccess: () => setAviso(T.tirada(etiqueta.nome)),
      onError: (erro) => setAviso(erro?.message || T.erroAoTirar),
    });
  }

  const faixa = (
    <div
      aria-label={T.daConversa}
      className={cn(
        'relative flex flex-wrap items-center gap-1.5',
        !noPainel && 'border-b border-border px-3 py-2',
      )}
      data-conversa-etiquetas={conversa.id}
      role="group"
    >
      <Tags aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      <PresencaDeItens>
        {postas.map((etiqueta) => (
          <ItemPresente key={etiqueta.id} as="span" className="inline-flex max-w-full min-w-0">
            <EtiquetaChip
              etiqueta={etiqueta}
              onTirar={muda ? () => tirarDaConversa(etiqueta) : null}
              tirando={tirar.isPending}
            />
          </ItemPresente>
        ))}
      </PresencaDeItens>
      {muda && (
        <Popover onOpenChange={setAberto} open={aberto}>
          <PopoverTrigger
            aria-label={T.adicionarAriaLabel}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'xs' }),
              'h-6 rounded-full border-dashed font-normal',
            )}
            disabled={!cabeMais}
            title={cabeMais ? undefined : T.limiteDaConversa(LIMITES_DAS_ETIQUETAS.POR_CONVERSA)}
          >
            <Plus aria-hidden="true" data-icon="inline-start" />
            {T.adicionar}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 max-w-[calc(100vw-1.5rem)]">
            <Combobox gerencia={gerencia} onEscolher={escolher} postas={postas} />
          </PopoverContent>
        </Popover>
      )}
      {muda && !cabeMais && (
        <span className="flow-aparece text-2xs text-muted-foreground">
          {T.limiteDaConversa(LIMITES_DAS_ETIQUETAS.POR_CONVERSA)}
        </span>
      )}
    </div>
  );

  return (
    <>
      {noPainel ? (
        faixa
      ) : (
        <Recolhivel aberto={postas.length > 0} className="shrink-0">
          {faixa}
        </Recolhivel>
      )}
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
