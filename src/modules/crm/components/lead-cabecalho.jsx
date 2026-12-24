/**
 * @file Cabeçalho do Sheet do lead. Com layout (`crm.layout`): título pelo identificador (com
 * fallback para o Nome), subtítulo " · " e destaques. Sem layout: o nome e uma frase do modo.
 * `arquivo` (`crm.arquivo`) traz o selo "Arquivado" e as ações de arquivo.
 */
import {
  Archive,
  ArchiveRestore,
  Download,
  MoreHorizontal,
  Pencil,
  ShieldOff,
  Shuffle,
  Trash2,
  UserPlus,
} from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';

import { TIPOS_CAMPO } from '../constants';
import { usePontuacaoDaPessoa } from '../hooks/use-pontuacao';
import { estaArquivado } from '../lib/arquivo';
import { lerValorDaColuna } from '../lib/colunas';
import { linksDoTelefone } from '../lib/contato';
import { colunaDoItem, SEPARADOR_SUBTITULO, subtituloDoLead, tituloDoLead } from '../lib/layout';
import { ID_EDITAR_LEAD } from '../rotas';
import { AcoesDoTelefone } from './acoes-do-telefone';
import { CelulaLead } from './celula-lead';
import { ControleTravado } from './controle-travado';
import { SeloAnonimizado } from './selo-anonimizado';
import { SeloEsfriando } from './selo-esfriando';
import { SeloPontuacao } from './selo-pontuacao';

// Trechos curtos (telefone, valor) ficam numa linha só; longos (e-mail) podem quebrar.
const TRECHO_CURTO = 24;

/** @param {{ texto: string }} props */
function TrechosDoSubtitulo({ texto }) {
  return texto.split(SEPARADOR_SUBTITULO).map((trecho, indice) => (
    <span key={indice}>
      {indice > 0 && SEPARADOR_SUBTITULO}
      <span className={trecho.length <= TRECHO_CURTO ? 'whitespace-nowrap' : undefined}>
        {trecho}
      </span>
    </span>
  ));
}

const DESCRICAO = Object.freeze({
  CRIANDO: 'Preencha os dados do lead.',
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
function Destaques({ lead, itens, nomePorId, entrar }) {
  if (itens.length === 0) {
    return null;
  }

  return (
    <dl className={cn('grid grid-cols-2 gap-2 sm:grid-cols-3', entrar && 'flow-aparece')}>
      {itens.map((item) => {
        const coluna = colunaDoItem(item);
        const valor = lerValorDaColuna(lead, coluna);
        const ehTelefone = item.tipo === TIPOS_CAMPO.TELEFONE;

        return (
          <div
            className="relative flex min-w-0 flex-col justify-between gap-1 rounded-lg border border-border/80 bg-background/80 px-3 py-2"
            key={item.ref}
          >
            <dt
              className={cn(
                'meta-label wrap-anywhere text-muted-foreground',
                ehTelefone && linksDoTelefone(valor) && 'pr-16',
              )}
            >
              {item.label}
            </dt>
            <dd className="min-w-0 wrap-anywhere text-sm font-medium text-foreground tabular-nums">
              <CelulaLead coluna={coluna} nomePorId={nomePorId} valor={valor} />
              {/* No canto do cartão, para o valor ficar na mesma linha dos vizinhos. */}
              {ehTelefone && (
                <span className="absolute top-1 right-1.5">
                  <AcoesDoTelefone compacto telefone={valor} />
                </span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

const MOTIVO_ANONIMIZADO = 'Lead anonimizado não pode ser editado';

/** Menu "⋯" do lead: arquivar (`crm.arquivo`), Exportar e Anonimizar (LGPD, gestão) e Excluir. */
function MaisAcoes({ arquivo, onExcluir, onAnonimizar, onExportar }) {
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
      <DropdownMenuContent align="start" className="w-56 ring-border">
        {arquivo && (
          <DropdownMenuItem
            disabled={arquivo.ocupado}
            onClick={arquivo.arquivado ? arquivo.onDesarquivar : arquivo.onArquivar}
          >
            {arquivo.arquivado ? (
              <ArchiveRestore aria-hidden="true" />
            ) : (
              <Archive aria-hidden="true" />
            )}
            {arquivo.arquivado ? 'Desarquivar' : 'Arquivar'}
          </DropdownMenuItem>
        )}
        {onExportar && (
          <DropdownMenuItem onClick={onExportar}>
            <Download aria-hidden="true" />
            Exportar dados do titular…
          </DropdownMenuItem>
        )}
        {onAnonimizar && (
          <DropdownMenuItem onClick={onAnonimizar}>
            <ShieldOff aria-hidden="true" />
            Anonimizar…
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={onExcluir} variant="destructive">
          <Trash2 aria-hidden="true" />
          Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Ações do lead aberto: Editar em destaque e o resto no "⋯": Arquivar/Desarquivar (com
 * `crm.arquivo`) e Excluir, com a confirmação explicando o efeito.
 * `onAnonimizar` (LGPD, só gestão) entra no "⋯". Lead anonimizado: Editar
 * travado, com o motivo.
 */
function AcoesDoLead({ arquivo, anonimizado, onEditar, onExcluir, onAnonimizar, onExportar }) {
  const editar = (
    <ControleTravado motivo={anonimizado ? MOTIVO_ANONIMIZADO : null} motivoId="lead-editar-motivo">
      <Button
        aria-describedby={anonimizado ? 'lead-editar-motivo' : undefined}
        className={anonimizado ? 'pointer-events-none' : undefined}
        disabled={anonimizado}
        id={ID_EDITAR_LEAD}
        onClick={onEditar}
        size="sm"
        variant="outline"
      >
        <Pencil aria-hidden="true" />
        Editar
      </Button>
    </ControleTravado>
  );

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {editar}
      <MaisAcoes
        arquivo={arquivo}
        onAnonimizar={onAnonimizar}
        onExcluir={onExcluir}
        onExportar={onExportar}
      />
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
 *   onExportar?: () => void,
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
  onExportar,
}) {
  const titulo = criando ? 'Novo lead' : lead ? tituloDoLead(lead, layout?.identificador) : 'Lead';
  const subtitulo =
    lead && layout && !criando ? subtituloDoLead(lead, layout.subtitulo, nomePorId) : '';
  const modo = criando ? DESCRICAO.CRIANDO : editando ? DESCRICAO.EDITANDO : DESCRICAO.VENDO;
  const arquivado = Boolean(arquivo) && !criando && estaArquivado(lead);
  // Pontuação da conversa (S2-E06): só lê quando há pessoa já salva e não anonimizada.
  const pontuacao = usePontuacaoDaPessoa(lead?.id, {
    enabled: !criando && !lead?.anonimizado_em,
  });
  // Só esmaece o que chegou com a ficha já aberta.
  const esperouPontuacao = useEsperou(!pontuacao.data);
  const estavaAtivo = useEsperou(Boolean(lead) && !arquivado);
  const estavaSemDestaques = useEsperou(editando || !lead || !layout);

  return (
    <SheetHeader className="shrink-0 border-b border-border bg-surface/60 px-6 pt-5 pb-4">
      {/* Carregar, editar e cancelar mudam a altura do cabeçalho. */}
      <AlturaNaTroca
        chave={`${Boolean(lead)}-${Boolean(layout)}-${editando}`}
        className="grid gap-3.5"
      >
        <div className="flex items-start gap-3 pr-9">
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-sm font-semibold text-primary"
          >
            {criando ? <UserPlus className="size-4.5" /> : iniciaisDoTitulo(titulo)}
          </span>
          <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <SheetTitle className="min-w-0 wrap-anywhere">{titulo}</SheetTitle>
              {arquivado && (
                <Badge className={estavaAtivo ? 'flow-aparece' : undefined} variant="outline">
                  <Archive aria-hidden="true" />
                  Arquivado
                </Badge>
              )}
              {!criando && <SeloEsfriando esfriandoDesde={lead?.esfriando_desde} />}
              {!criando && <SeloAnonimizado anonimizadoEm={lead?.anonimizado_em} />}
              {!criando && pontuacao.data && (
                <span className={cn('inline-flex max-w-full', esperouPontuacao && 'flow-aparece')}>
                  <SeloPontuacao pontuacao={pontuacao.data} />
                </span>
              )}
            </div>
            {/* Com subtítulo, ele descreve o lead; a frase do modo vira só leitor de tela.
                Em leitura sem subtítulo, "Dados do lead." não acrescenta nada visualmente. */}
            <SheetDescription
              className={cn('wrap-anywhere', !subtitulo && modo === DESCRICAO.VENDO && 'sr-only')}
            >
              {subtitulo ? <TrechosDoSubtitulo texto={subtitulo} /> : modo}
              {subtitulo && <span className="sr-only">. {modo}</span>}
            </SheetDescription>
            {/* M12: a regra de distribuição que escolheu o responsável. */}
            {!criando && lead?.atribuido_por_regra_nome && (
              <p className="flex items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
                <Shuffle aria-hidden="true" className="size-3.5 shrink-0" />
                <span>
                  Atribuído pela regra{' '}
                  <span className="font-medium text-foreground">
                    {lead.atribuido_por_regra_nome}
                  </span>
                </span>
              </p>
            )}
          </div>
        </div>

        {lead && layout && !criando && !editando && (
          <Destaques
            entrar={estavaSemDestaques}
            itens={layout.destaques}
            lead={lead}
            nomePorId={nomePorId}
          />
        )}

        {!criando && lead && !editando && (
          <AcoesDoLead
            anonimizado={Boolean(lead.anonimizado_em)}
            arquivo={arquivo && { ...arquivo, arquivado }}
            onAnonimizar={onAnonimizar}
            onExportar={onExportar}
            onEditar={onEditar}
            onExcluir={onExcluir}
          />
        )}
      </AlturaNaTroca>
    </SheetHeader>
  );
}
