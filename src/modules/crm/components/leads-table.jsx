/**
 * @file O link que abre o lead fica na 1ª coluna — o alvo do Enter e do foco de volta; o clique
 * no resto da linha é só atalho de mouse.
 */
import { RotateCcw, ShieldOff } from 'lucide-react';
import { Link } from 'react-router-dom';

import { TableSkeleton } from '@/components/loading-skeletons';
import { LoadingState } from '@/components/loading-state';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

import { useTabelaEmCartoes } from '../hooks/use-tabela-em-cartoes';
import { textoDaPurga } from '../lib/arquivo';
import { lerValorDaColuna } from '../lib/colunas';
import { tituloDoLead } from '../lib/layout';
import { ROTAS_CRM } from '../rotas';
import { AcoesLead } from './acoes-lead';
import { BotaoIcone } from './botao-icone';
import { CelulaLead } from './celula-lead';
import { LinkDoLead } from './link-do-lead';
import { SeloAnonimizado } from './selo-anonimizado';
import { SeloEsfriando } from './selo-esfriando';

const LINHAS_SKELETON = 8;
/** Nome à esquerda e menu à direita não saem da tela quando a tabela rola. */
const FIXA = 'sticky z-10 bg-card group-hover/linha:bg-muted';
const FIXA_ESQUERDA = `${FIXA} left-0 min-w-52 max-w-64 whitespace-normal`;
const FIXA_DIREITA = `${FIXA} right-0`;
/** A linha de títulos tem fundo próprio no tema claro. */
const FUNDO_DO_TITULO = 'bg-surface dark:bg-card';
/** No cartão, o resumo que decide se vale abrir o lead. */
const COLUNAS_DO_CARTAO = ['telefone', 'status', 'valor'];
const MAXIMO_NO_CARTAO = 3;

/** Marca ou desmarca a página inteira (edição em massa). Com `comTexto`, o rótulo aparece. */
function SelecionarPagina({ selecao, leads, comTexto = false }) {
  const marcados = leads.filter((lead) => selecao.ids.has(lead.id)).length;
  const todos = leads.length > 0 && marcados === leads.length;

  const rotulo = todos ? 'Desmarcar os leads desta página' : 'Selecionar os leads desta página';
  const caixa = (
    <Checkbox
      aria-label={rotulo}
      checked={todos}
      disabled={!todos && selecao.cheia}
      indeterminate={marcados > 0 && !todos}
      onCheckedChange={() => selecao.alternarPagina(leads)}
    />
  );

  return comTexto ? (
    <Label className="w-fit px-3 pointer-coarse:min-h-11">
      {caixa}
      {rotulo}
    </Label>
  ) : (
    caixa
  );
}

function Cabecalho({ colunas, identificador, comAcoes, lixeira, selecao = null, leads = [] }) {
  return (
    <TableHeader>
      <TableRow>
        {selecao && (
          <TableHead className="w-10" scope="col">
            {selecao.emMassa ? (
              <SelecionarPagina leads={leads} selecao={selecao} />
            ) : (
              <span className="sr-only">Selecionar</span>
            )}
          </TableHead>
        )}
        {identificador && (
          <TableHead className={`${FIXA_ESQUERDA} ${FUNDO_DO_TITULO}`} scope="col">
            {identificador.label}
          </TableHead>
        )}
        {colunas.map((coluna, indice) => (
          <TableHead
            className={
              !identificador && indice === 0 ? `${FIXA_ESQUERDA} ${FUNDO_DO_TITULO}` : undefined
            }
            key={coluna.id}
            scope="col"
          >
            {coluna.label}
          </TableHead>
        ))}
        {lixeira && <TableHead scope="col">Exclusão</TableHead>}
        {comAcoes && (
          <TableHead className={`${FIXA_DIREITA} ${FUNDO_DO_TITULO} w-10`} scope="col">
            <span className="sr-only">Ações</span>
          </TableHead>
        )}
      </TableRow>
    </TableHeader>
  );
}

/**
 * Espera da lista: cartões abaixo de `lg`, tabela no resto. Sem os campos (`colunas` ainda por chegar),
 * não desenha uma tabela de uma coluna só.
 *
 * @param {{
 *   colunas: import('../lib/colunas').Coluna[],
 *   identificador?: import('../lib/layout').ItemLayout | null,
 * }} props
 */
export function LeadsTableSkeleton({ colunas, identificador }) {
  const emCartoes = useTabelaEmCartoes();

  if (emCartoes || colunas.length < 2) {
    return <TableSkeleton label="Carregando leads…" rows={LINHAS_SKELETON} />;
  }

  return (
    <Card layout="plain" className="theme-data-table overflow-x-auto" aria-busy="true">
      <LoadingState somenteLeitor label="Carregando leads…" />
      <Table>
        <Cabecalho colunas={colunas} identificador={identificador} />
        <TableBody>
          {Array.from({ length: LINHAS_SKELETON }, (_, linha) => (
            <TableRow key={linha}>
              {identificador && (
                <TableCell>
                  <Skeleton className="h-5 w-32" />
                </TableCell>
              )}
              {colunas.map((coluna) => (
                <TableCell key={coluna.id}>
                  <Skeleton className="h-5 w-24" />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

/**
 * Clique em controle interno não deve abrir a linha: link, botão, menu e o
 * checkbox — que no Base UI é um `<span role="checkbox">` com `<input>`
 * oculto, não um `<button>`. A célula da seleção inteira (`data-selecao`)
 * também conta: errar o box por pouco não pode abrir o lead.
 */
const CONTROLES = 'a, button, input, label, [role="menuitem"], [role="checkbox"], [data-selecao]';

function cliqueEmControle(event) {
  return event.target instanceof Element && event.target.closest(CONTROLES);
}

/**
 * @typedef {{
 *   ids: Set<string>,
 *   cheia: boolean,
 *   alternar: (lead: import('../types').Lead) => void,
 *   alternarPagina: (leads: import('../types').Lead[]) => void,
 *   emMassa: boolean,
 * }} SelecaoDaTabela  com `cheia`, só os marcados continuam clicáveis;
 *   `emMassa` (`crm.massa`) põe o "selecionar a página" no cabeçalho
 */

/**
 * Lead descartado numa mesclagem: não se restaura (409). O back garante
 * `mesclado_em_id` e `mesclado_em_nome` (o nome atual do que ficou) juntos;
 * o nome é o link para ele.
 */
function MescladoEm({ lead }) {
  return (
    <span className="text-xs">
      Mesclado em{' '}
      <Link
        className="underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        to={ROTAS_CRM.lead(lead.mesclado_em_id)}
      >
        {lead.mesclado_em_nome}
      </Link>
    </span>
  );
}

/**
 * Título do lead com os selos "Esfriando" e "Anonimizado" ao lado — fora do
 * link, para o nome acessível do link continuar sendo só o título.
 */
function ComSelo({ lead, children }) {
  if (!lead.esfriando_desde && !lead.anonimizado_em) {
    return children;
  }

  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {children}
      <SeloEsfriando esfriandoDesde={lead.esfriando_desde} />
      <SeloAnonimizado anonimizadoEm={lead.anonimizado_em} />
    </span>
  );
}

/** Lixeira: o lead não abre (o back dá 404); a ação da linha é restaurar. */
function Restaurar({ lead, titulo, restaurando, onRestaurar }) {
  return (
    <Button
      aria-busy={restaurando}
      aria-label={`Restaurar ${titulo}`}
      disabled={restaurando}
      onClick={() => onRestaurar(lead)}
      size="sm"
      variant="ghost"
      loading={restaurando}
      loadingText="Restaurando…"
    >
      <RotateCcw aria-hidden="true" />
      {'Restaurar'}
    </Button>
  );
}

/** O lead em cartão (celular e tablet): nome, menu e o resumo; a ficha tem o resto. */
function CartaoDoLead({
  acoes,
  colunas,
  identificador,
  lead,
  lixeira,
  nomePorId,
  onAbrir,
  selecao,
}) {
  const titulo = tituloDoLead(lead, identificador);
  const resumo = COLUNAS_DO_CARTAO.map((id) => colunas.find((coluna) => coluna.id === id)).filter(
    Boolean,
  );
  const visiveis = (resumo.length > 0 ? resumo : colunas.slice(1)).slice(0, MAXIMO_NO_CARTAO);

  return (
    <Card
      as="li"
      className="grid gap-2 p-3"
      data-item-animado={lead.id}
      data-interactive={lixeira ? undefined : 'true'}
      data-selected={selecao?.ids.has(lead.id) || undefined}
      layout="plain"
      onClick={lixeira ? undefined : (event) => !cliqueEmControle(event) && onAbrir(lead.id)}
    >
      <div className="flex items-center gap-2">
        {selecao && (
          <span data-selecao>
            <Checkbox
              aria-label={`Selecionar ${titulo}`}
              checked={selecao.ids.has(lead.id)}
              disabled={selecao.cheia && !selecao.ids.has(lead.id)}
              onCheckedChange={() => selecao.alternar(lead)}
            />
          </span>
        )}
        <div className="min-w-0 flex-1 text-sm font-medium break-words">
          {lixeira ? (
            titulo
          ) : (
            <ComSelo lead={lead}>
              <LinkDoLead lead={lead} titulo={titulo}>
                {titulo}
              </LinkDoLead>
            </ComSelo>
          )}
        </div>
        {acoes}
      </div>
      {lixeira ? (
        <p className="text-xs text-muted-foreground">
          {lead.mesclado_em_id ? <MescladoEm lead={lead} /> : textoDaPurga(lead.purga_em)}
        </p>
      ) : (
        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {visiveis.map((coluna) => (
            <div key={coluna.id}>
              <dt className="sr-only">{coluna.label}</dt>
              <dd>
                <CelulaLead
                  coluna={coluna}
                  nomePorId={nomePorId}
                  valor={lerValorDaColuna(lead, coluna)}
                />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}

/**
 * O link que abre o lead fica na 1ª coluna — o alvo do Enter e do foco de
 * volta; o clique no resto da linha é só atalho de mouse. Com layout
 * (`identificador`), a 1ª coluna é sempre o identificador, fixa; sem, é a
 * primeira coluna visível (existe mesmo se o usuário esconder "Nome").
 * Na lixeira (`lixeira`), a linha não abre nada: sem link, com o prazo da
 * purga e "Restaurar" no lugar do menu.
 *
 * @param {{
 *   colunas: import('../lib/colunas').Coluna[],
 *   identificador?: import('../lib/layout').ItemLayout | null,
 *   leads: import('../types').Lead[],
 *   nomePorId: Map<string, string>,
 *   atualizando?: boolean,
 *   onAbrir: (id: string) => void,
 *   onEditar: (id: string) => void,
 *   onExcluir: (lead: import('../types').Lead) => void,
 *   onArquivar?: (lead: import('../types').Lead) => void,
 *   onDesarquivar?: (lead: import('../types').Lead) => void,
 *   lixeira?: boolean,
 *   onRestaurar?: (lead: import('../types').Lead) => void,
 *   restaurandoId?: string | null,
 *   onMesclar?: (lead: import('../types').Lead) => void,
 *   onAnonimizar?: (lead: import('../types').Lead) => void,
 *   selecao?: SelecaoDaTabela | null,
 * }} props `selecao` (mesclar 2 leads ou editar em massa) põe um checkbox por linha
 */
export function LeadsTable({
  colunas,
  identificador,
  leads,
  nomePorId,
  atualizando = false,
  onAbrir,
  onEditar,
  onExcluir,
  onArquivar,
  onDesarquivar,
  lixeira = false,
  onRestaurar,
  restaurandoId = null,
  onMesclar,
  onAnonimizar,
  selecao = null,
}) {
  const emCartoes = useTabelaEmCartoes();

  /** O menu da linha; na lixeira, restaurar e anonimizar. */
  function acoesDoLead(lead, titulo) {
    if (!lixeira) {
      return (
        <AcoesLead
          lead={lead}
          onArquivar={onArquivar && (() => onArquivar(lead))}
          onDesarquivar={onDesarquivar && (() => onDesarquivar(lead))}
          onEditar={() => onEditar(lead.id)}
          onExcluir={() => onExcluir(lead)}
          onAnonimizar={onAnonimizar && (() => onAnonimizar(lead))}
          onMesclar={onMesclar && (() => onMesclar(lead))}
        />
      );
    }

    if (lead.mesclado_em_id) {
      return null;
    }

    return (
      <span className="inline-flex items-center gap-1">
        <Restaurar
          lead={lead}
          onRestaurar={onRestaurar}
          restaurando={restaurandoId === lead.id}
          titulo={titulo}
        />
        {/* O lead da lixeira não abre: a linha é o único caminho para anonimizar. */}
        {onAnonimizar && !lead.anonimizado_em && (
          <BotaoIcone
            icone={ShieldOff}
            onClick={() => onAnonimizar(lead)}
            rotulo={`Anonimizar ${titulo}`}
          />
        )}
      </span>
    );
  }

  if (emCartoes) {
    return (
      <div className="grid gap-2">
        {selecao?.emMassa && leads.length > 0 && (
          <SelecionarPagina comTexto leads={leads} selecao={selecao} />
        )}
        <ListaAnimada
          aria-busy={atualizando}
          aria-label="Leads"
          className={cn(
            'grid gap-2 transition-opacity duration-(--motion-duration-standard) sm:grid-cols-2',
            atualizando && 'opacity-60',
          )}
          ordem={leads.map((lead) => lead.id)}
        >
          {leads.map((lead) => (
            <CartaoDoLead
              acoes={acoesDoLead(lead, tituloDoLead(lead, identificador))}
              colunas={colunas}
              identificador={identificador}
              key={lead.id}
              lead={lead}
              lixeira={lixeira}
              nomePorId={nomePorId}
              onAbrir={onAbrir}
              selecao={selecao}
            />
          ))}
        </ListaAnimada>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'theme-data-table overflow-x-auto rounded-xl border border-border bg-card shadow-xs transition-opacity duration-(--motion-duration-standard)',
        atualizando && 'opacity-60',
      )}
      aria-busy={atualizando}
    >
      <Table>
        <Cabecalho
          colunas={colunas}
          comAcoes
          leads={leads}
          selecao={selecao}
          identificador={identificador}
          lixeira={lixeira}
        />
        <ListaAnimada
          as="tbody"
          className="[&_tr:last-child]:border-0"
          data-slot="table-body"
          ordem={leads.map((lead) => lead.id)}
        >
          {leads.map((lead) => {
            const titulo = tituloDoLead(lead, identificador);

            return (
              <TableRow
                data-item-animado={lead.id}
                data-selected={selecao?.ids.has(lead.id) || undefined}
                className={cn('group/linha', !lixeira && 'hover:bg-muted/40')}
                data-interactive={lixeira ? undefined : 'true'}
                key={lead.id}
                onClick={
                  lixeira ? undefined : (event) => !cliqueEmControle(event) && onAbrir(lead.id)
                }
              >
                {selecao && (
                  <TableCell className="py-1" data-selecao>
                    <Checkbox
                      aria-label={`Selecionar ${titulo}`}
                      checked={selecao.ids.has(lead.id)}
                      disabled={selecao.cheia && !selecao.ids.has(lead.id)}
                      onCheckedChange={() => selecao.alternar(lead)}
                    />
                  </TableCell>
                )}
                {identificador && (
                  <TableCell className={`${FIXA_ESQUERDA} font-medium`}>
                    {lixeira ? (
                      titulo
                    ) : (
                      <ComSelo lead={lead}>
                        <LinkDoLead lead={lead} titulo={titulo}>
                          {titulo}
                        </LinkDoLead>
                      </ComSelo>
                    )}
                  </TableCell>
                )}
                {colunas.map((coluna, indice) => {
                  const comLink = !lixeira && !identificador && indice === 0;
                  const celula = (
                    <CelulaLead
                      coluna={coluna}
                      cortar
                      nomePorId={nomePorId}
                      // Célula dentro do link do lead: e-mail/URL nela viram texto.
                      semLink={comLink}
                      valor={lerValorDaColuna(lead, coluna)}
                    />
                  );

                  return (
                    <TableCell
                      className={cn(
                        comLink && 'font-medium',
                        !identificador && indice === 0 && FIXA_ESQUERDA,
                      )}
                      key={coluna.id}
                    >
                      {comLink ? (
                        <ComSelo lead={lead}>
                          <LinkDoLead lead={lead}>{celula}</LinkDoLead>
                        </ComSelo>
                      ) : (
                        celula
                      )}
                    </TableCell>
                  );
                })}
                {lixeira && (
                  <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                    {lead.mesclado_em_id ? <MescladoEm lead={lead} /> : textoDaPurga(lead.purga_em)}
                  </TableCell>
                )}
                <TableCell className={`${FIXA_DIREITA} py-1 text-right`}>
                  {acoesDoLead(lead, titulo)}
                </TableCell>
              </TableRow>
            );
          })}
        </ListaAnimada>
      </Table>
    </div>
  );
}
