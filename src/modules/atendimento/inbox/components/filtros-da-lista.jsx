/**
 * @file Filtros da lista do inbox (INB-03): à vista, "Todas", "Minhas", "Sem responsável" e
 * "Esperando a equipe"; os demais, a fila e as etiquetas ficam no botão "Filtros (n)". As
 * contagens vêm do back (`/atendimento/conversas/contagens`) e o filtro vive na URL.
 */
import { SlidersHorizontal } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

import { CHIP_ATIVO, ChipDeFiltro } from '../../components/chip-de-filtro';
import { FILTROS_DA_LISTA } from '../constants';
import { useFiltroDaLista } from '../hooks/use-filtro-da-lista';
import { useFiltroPorEtiqueta } from '../hooks/use-filtro-por-etiqueta';
import { useFiltroPorFila } from '../hooks/use-filtro-por-fila';
import { useContagensDasConversas } from '../hooks/use-inbox';
import { TEXTOS_INBOX as T } from '../lib/inbox-textos';
import { FiltroPorEtiqueta } from './filtro-por-etiqueta';
import { FiltroPorFila } from './filtro-por-fila';

const numero = new Intl.NumberFormat('pt-BR');

/** Chip, o texto e a chave da contagem em `GET /atendimento/conversas/contagens`. */
const CHIPS_A_VISTA = Object.freeze([
  { filtro: null, rotulo: T.filtros.todas, contagem: null },
  { filtro: FILTROS_DA_LISTA.MINHAS, rotulo: T.filtros.minhas, contagem: 'minhas' },
  { filtro: FILTROS_DA_LISTA.SEM_DONO, rotulo: T.filtros.semDono, contagem: 'semDono' },
  {
    filtro: FILTROS_DA_LISTA.AGUARDANDO_HUMANO,
    rotulo: T.filtros.aguardandoHumano,
    contagem: 'aguardandoHumano',
  },
]);

const CHIPS_NO_BOTAO = Object.freeze([
  { filtro: FILTROS_DA_LISTA.COM_BOT, rotulo: T.filtros.comBot, contagem: 'comBot' },
  {
    filtro: FILTROS_DA_LISTA.AGUARDANDO_APROVACAO,
    rotulo: T.filtros.aguardandoAprovacao,
    contagem: 'aguardandoAprovacao',
  },
  // S2-G05: pendentes e adiadas não têm contagem no back (sem `contagem`, o chip não mostra número).
  { filtro: FILTROS_DA_LISTA.PENDENTES, rotulo: T.filtros.pendentes, contagem: null },
  { filtro: FILTROS_DA_LISTA.ADIADAS, rotulo: T.filtros.adiadas, contagem: null },
  { filtro: FILTROS_DA_LISTA.ENCERRADAS, rotulo: T.filtros.encerradas, contagem: 'encerradas' },
]);

/** Enquanto a contagem não chega, o chip mostra um traço (não um zero falso). */
const SEM_CONTAGEM = '–';

/** @param {{ chips: typeof CHIPS_A_VISTA }} props */
function Chips({ chips }) {
  const [filtro, mudar] = useFiltroDaLista();
  const { data: contagens } = useContagensDasConversas();

  return chips.map(({ filtro: chave, rotulo, contagem }) => {
    const ativo = filtro === chave;
    const valor = contagem ? contagens?.[contagem] : undefined;

    return (
      <ChipDeFiltro
        key={rotulo}
        ativo={ativo}
        className="gap-1 px-2.5"
        // "Todas" desmarca o que estiver marcado (clicar no marcado devolve `null`).
        onClick={() => (chave ?? filtro) && mudar(chave ?? filtro)}
      >
        {rotulo}
        {contagem && (
          <span className="text-muted-foreground tabular-nums" data-contagem={contagem}>
            {typeof valor === 'number' ? numero.format(valor) : SEM_CONTAGEM}
          </span>
        )}
      </ChipDeFiltro>
    );
  });
}

export function FiltrosDaLista() {
  const [filtro] = useFiltroDaLista();
  const [fila] = useFiltroPorFila();
  const { filtro: etiquetas } = useFiltroPorEtiqueta();
  const marcadosNoBotao =
    Number(CHIPS_NO_BOTAO.some((chip) => chip.filtro === filtro)) +
    Number(Boolean(fila)) +
    etiquetas.ids.length;

  return (
    <div
      aria-label={T.filtros.titulo}
      className="flex flex-wrap gap-1 border-b border-border px-3 py-2"
      role="group"
    >
      <Chips chips={CHIPS_A_VISTA} />
      <Popover>
        <PopoverTrigger
          className={cn(
            buttonVariants({ variant: 'outline', size: 'sm' }),
            'h-8 gap-1 rounded-full px-2.5 font-normal pointer-coarse:min-h-11',
            marcadosNoBotao > 0 && CHIP_ATIVO,
          )}
        >
          <SlidersHorizontal aria-hidden="true" data-icon="inline-start" />
          {T.filtros.maisFiltros}
          {marcadosNoBotao > 0 && ` (${marcadosNoBotao})`}
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="grid max-h-[60dvh] w-80 max-w-[calc(100vw-1.5rem)] gap-0 overflow-y-auto p-0"
          data-mais-filtros=""
        >
          <div className="flex flex-wrap gap-1.5 px-3 py-2">
            <Chips chips={CHIPS_NO_BOTAO} />
          </div>
          <FiltroPorFila />
          <FiltroPorEtiqueta />
        </PopoverContent>
      </Popover>
    </div>
  );
}
