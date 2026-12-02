/**
 * @file Cabeçalho do Sheet do lead. Com layout (`crm.layout`): título pelo identificador (com
 * fallback para o Nome), subtítulo " · " e destaques. Sem layout: o nome e uma frase do modo.
 * `arquivo` (`crm.arquivo`) traz o selo "Arquivado" e as ações de arquivo.
 */
import {
  Archive,
  ArchiveRestore,
  MoreHorizontal,
  Pencil,
  ShieldOff,
  Shuffle,
  Trash2,
  UserPlus,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

import { estaArquivado } from '../lib/arquivo';
import { lerValorDaColuna } from '../lib/colunas';
import { colunaDoItem, subtituloDoLead, tituloDoLead } from '../lib/layout';
import { CelulaLead } from './celula-lead';
import { ControleTravado } from './controle-travado';
import { SeloAnonimizado } from './selo-anonimizado';
import { SeloEsfriando } from './selo-esfriando';

const DESCRICAO = Object.freeze({
  CRIANDO: 'Preencha os dados do contato.',
  EDITANDO: 'Editando o lead.',
  VENDO: 'Dados do lead.',
});

/** Iniciais do lead (até 2 letras) para ancorar visualmente o cabeçalho do drawer. */
function iniciaisDoTitulo(titulo) {
  const partes = String(titulo ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (partes.length === 0) {
    return 'L';
  }

  if (partes.length === 1) {
    return partes[0].slice(0, 1).toUpperCase();
  }

  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

/** Chips de destaque em grade uniforme: rótulo pequeno + valor no mesmo formato da tabela. */
function Destaques({ lead, itens, nomePorId }) {
  if (itens.length === 0) {
    return null;
  }

  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {itens.map((item) => {
        const coluna = colunaDoItem(item);

        return (
          <div
            className="flex min-w-0 flex-col justify-between gap-1 rounded-lg border border-border/80 bg-background/80 px-3 py-2"
            key={item.ref}
          >
            <dt className="truncate text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {item.label}
            </dt>
            <dd className="min-w-0 truncate text-sm font-medium text-foreground tabular-nums">
              <CelulaLead
                coluna={coluna}
                nomePorId={nomePorId}
                valor={lerValorDaColuna(lead, coluna)}
              />
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

const MOTIVO_ANONIMIZADO = 'Lead anonimizado não pode ser editado';

/** Menu "⋯" do lead: Excluir (com `crm.arquivo`) e Anonimizar (LGPD, gestão). */
function MaisAcoes({ comExcluir, onExcluir, onAnonimizar }) {
  if (!comExcluir && !onAnonimizar) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Mais ações do lead"
        className={buttonVariants({
          variant: 'ghost',
          size: 'icon-sm',
          className: 'text-muted-foreground hover:text-foreground',
        })}
      >
        <MoreHorizontal aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44 ring-border">
        {onAnonimizar && (
          <DropdownMenuItem onClick={onAnonimizar}>
            <ShieldOff aria-hidden="true" />
            Anonimizar…
          </DropdownMenuItem>
        )}
        {comExcluir && (
          <DropdownMenuItem onClick={onExcluir} variant="destructive">
            <Trash2 aria-hidden="true" />
            Excluir
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Ações do lead aberto. Com `crm.arquivo`, Arquivar/Desarquivar é o destaque
 * e Excluir (lixeira) vai para o "⋯"; sem a flag, Excluir em vermelho.
 * `onAnonimizar` (LGPD, só gestão) entra no "⋯". Lead anonimizado: Editar
 * travado, com o motivo.
 */
function AcoesDoLead({ arquivo, anonimizado, onEditar, onExcluir, onAnonimizar }) {
  const editar = (
    <ControleTravado motivo={anonimizado ? MOTIVO_ANONIMIZADO : null} motivoId="lead-editar-motivo">
      <Button
        aria-describedby={anonimizado ? 'lead-editar-motivo' : undefined}
        className={anonimizado ? 'pointer-events-none' : 'border border-border/80'}
        disabled={anonimizado}
        onClick={onEditar}
        size="sm"
        variant="secondary"
      >
        <Pencil aria-hidden="true" />
        Editar
      </Button>
    </ControleTravado>
  );

  if (!arquivo) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {editar}
        <Button onClick={onExcluir} size="sm" variant="destructive">
          <Trash2 aria-hidden="true" />
          Excluir
        </Button>
        <MaisAcoes comExcluir={false} onAnonimizar={onAnonimizar} />
      </div>
    );
  }

  const { arquivado, ocupado, onArquivar, onDesarquivar } = arquivo;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {editar}
      <Button
        aria-busy={ocupado}
        className="text-muted-foreground hover:text-foreground"
        disabled={ocupado}
        onClick={arquivado ? onDesarquivar : onArquivar}
        size="sm"
        variant="ghost"
        loading={ocupado}
      >
        {arquivado ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
        {arquivado ? 'Desarquivar' : 'Arquivar'}
      </Button>
      <MaisAcoes comExcluir onAnonimizar={onAnonimizar} onExcluir={onExcluir} />
    </div>
  );
}

/**
 * Cabeçalho do Sheet do lead. Com layout (`crm.layout`): título pelo
 * identificador (com fallback para o Nome), subtítulo " · " e destaques.
 * Sem layout: o nome e uma frase do modo. `arquivo` (`crm.arquivo`) traz o
 * selo "Arquivado" e as ações de arquivo.
 *
 * @param {{
 *   criando: boolean,
 *   editando: boolean,
 *   lead: import('../types').Lead | undefined,
 *   layout: import('../lib/layout').LayoutEfetivo | null,
 *   nomePorId: Map<string, string>,
 *   onEditar: () => void,
 *   onExcluir: () => void,
 *   arquivo?: { ocupado: boolean, onArquivar: () => void, onDesarquivar: () => void } | null,
 *   onAnonimizar?: () => void,
 * }} props `onAnonimizar`: só para gestão com `crm.lgpd`
 */
export function LeadCabecalho({
  criando,
  editando,
  lead,
  layout,
  nomePorId,
  onEditar,
  onExcluir,
  arquivo = null,
  onAnonimizar,
}) {
  const titulo = criando ? 'Novo lead' : lead ? tituloDoLead(lead, layout?.identificador) : 'Lead';
  const subtitulo =
    lead && layout && !criando ? subtituloDoLead(lead, layout.subtitulo, nomePorId) : '';
  const modo = criando ? DESCRICAO.CRIANDO : editando ? DESCRICAO.EDITANDO : DESCRICAO.VENDO;
  const arquivado = Boolean(arquivo) && !criando && estaArquivado(lead);

  return (
    <SheetHeader className="shrink-0 gap-3.5 border-b border-border bg-surface/60 px-6 pt-5 pb-4">
      <div className="flex items-start gap-3 pr-9">
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-sm font-semibold text-primary"
        >
          {criando ? <UserPlus className="size-4.5" /> : iniciaisDoTitulo(titulo)}
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle className="min-w-0 break-words">{titulo}</SheetTitle>
            {arquivado && (
              <Badge variant="outline">
                <Archive aria-hidden="true" />
                Arquivado
              </Badge>
            )}
            {!criando && <SeloEsfriando esfriandoDesde={lead?.esfriando_desde} />}
            {!criando && <SeloAnonimizado anonimizadoEm={lead?.anonimizado_em} />}
          </div>
          {/* Com subtítulo, ele descreve o lead; a frase do modo vira só leitor de tela.
              Em leitura sem subtítulo, "Dados do lead." não acrescenta nada visualmente. */}
          <SheetDescription
            className={cn('break-words', !subtitulo && modo === DESCRICAO.VENDO && 'sr-only')}
          >
            {subtitulo || modo}
            {subtitulo && <span className="sr-only">. {modo}</span>}
          </SheetDescription>
          {/* M12: a regra de distribuição que escolheu o responsável. */}
          {!criando && lead?.atribuido_por_regra_nome && (
            <p className="flex items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
              <Shuffle aria-hidden="true" className="size-3.5 shrink-0" />
              <span>
                Atribuído pela regra{' '}
                <span className="font-medium text-foreground">{lead.atribuido_por_regra_nome}</span>
              </span>
            </p>
          )}
        </div>
      </div>

      {lead && layout && !criando && !editando && (
        <Destaques itens={layout.destaques} lead={lead} nomePorId={nomePorId} />
      )}

      {!criando && lead && !editando && (
        <AcoesDoLead
          anonimizado={Boolean(lead.anonimizado_em)}
          arquivo={arquivo && { ...arquivo, arquivado }}
          onAnonimizar={onAnonimizar}
          onEditar={onEditar}
          onExcluir={onExcluir}
        />
      )}
    </SheetHeader>
  );
}
