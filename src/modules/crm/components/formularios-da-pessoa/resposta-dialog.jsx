/**
 * @file Uma resposta de formulário, como foi enviada, na versão que a pessoa viu. Para cada
 * campo do CRM, o que a resposta fez na ficha; o que ficou para revisar com valor diferente
 * pode ser gravado por "Usar este valor".
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { LoadingState } from '@/components/loading-state';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { useCampos } from '../../hooks/use-campos';
import { useAtualizarLead } from '../../hooks/use-lead-mutations';
import { useRespostaDeFormulario } from '../../hooks/use-links-formulario';
import { lerValorDoCampo } from '../../lib/colunas';
import { payloadDeUmCampo, podeEditarCampo, versaoDoLead } from '../../lib/form-lead';
import { formatarInstante } from '../../lib/formatadores';
import { textoDoValor } from '../../lib/layout';
import {
  MENSAGEM_RESPOSTAS_APAGADAS,
  podeUsarValor,
  respostasApagadas,
  resumoDaEscrita,
  rotuloDeQuemPreencheu,
  textoDaEscrita,
} from '../../lib/respostas-formulario';

const MARCA = 'border border-border px-1.5 text-2xs text-muted-foreground uppercase';
const CAMPOS_VAZIOS = [];

/** "Usar este valor": a edição normal do lead, com um campo só. */
function UsarValor({ lead, campo, valor, rotulo, onUsado }) {
  const atualizar = useAtualizarLead(lead.id);

  return (
    <div className="flex flex-col gap-1">
      <div>
        <Button
          aria-busy={atualizar.isPending}
          disabled={atualizar.isPending}
          onClick={() =>
            atualizar.mutate(
              { ...payloadDeUmCampo(campo, valor), expectedUpdatedAt: versaoDoLead(lead) },
              { onSuccess: onUsado },
            )
          }
          size="sm"
          type="button"
          variant="outline"
          loading={atualizar.isPending}
          loadingText="Gravando…"
        >
          {'Usar este valor'}
          <span className="sr-only"> em {rotulo}</span>
        </Button>
      </div>
      <Surge gap={1} visivel={Boolean(atualizar.error)}>
        {atualizar.error && <FieldError message={toApiError(atualizar.error).message} />}
      </Surge>
    </div>
  );
}

/** `apagada`: pessoa anonimizada (FM6), os valores vêm vazios e não aparecem. */
function Item({ item, lead, campos, nomePorId, usados, onUsado, apagada }) {
  const pergunta = 'pergunta' in item ? item.pergunta : null;
  const retrato = pergunta ?? item.campo;
  const rotulo = pergunta ? pergunta.rotulo : item.campo.label;
  const texto = item.oculto ? null : textoDoValor({ ...retrato, camada: 3 }, item.valor, nomePorId);
  const escrita = pergunta ? null : textoDaEscrita(item.escrita);
  // O campo de agora, em `/fields`: sem ele (oculto) ou só de ver, não dá para gravar.
  const campoAtual = pergunta ? null : campos.find((atual) => atual.id === item.campoId);
  const emRevisao = item.escrita?.resultado === 'revisao' && !usados.has(item.campoId);
  const textoAtual =
    emRevisao && !apagada && !item.oculto && campoAtual
      ? textoDoValor(campoAtual, lerValorDoCampo(lead, campoAtual), nomePorId)
      : undefined;
  const usavel =
    !apagada &&
    !usados.has(item.campoId) &&
    podeUsarValor(item) &&
    campoAtual &&
    podeEditarCampo(campoAtual);

  return (
    <li className="rounded-lg border border-border bg-surface px-3 py-2 text-sm">
      {/* "Usar este valor" tira a comparação: o cartão encolhe aos poucos. */}
      <AlturaNaTroca chave={String(usados.has(item.campoId))} className="grid gap-1.5">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className={MARCA}>{pergunta ? 'Pergunta' : 'Campo do CRM'}</span>
          <span className="font-medium">{rotulo}</span>
        </div>
        {item.oculto ? (
          <p className="text-muted-foreground">Restrito</p>
        ) : !apagada && textoAtual !== undefined ? (
          <div className="grid gap-2 rounded-md border border-border bg-card p-2.5 sm:grid-cols-2">
            <div className="grid gap-0.5">
              <span className="meta-label text-muted-foreground">Atual na ficha</span>
              <p className="break-words whitespace-pre-wrap text-muted-foreground">
                {textoAtual ?? 'Vazio'}
              </p>
            </div>
            <div className="grid gap-0.5 sm:border-l sm:border-border sm:pl-2.5">
              <span className="meta-label text-primary">Respondido no formulário</span>
              <p className="break-words whitespace-pre-wrap font-medium text-foreground">
                {texto ?? <span className="text-muted-foreground">Sem resposta</span>}
              </p>
            </div>
          </div>
        ) : (
          !apagada && (
            <p className="break-words whitespace-pre-wrap">
              {texto ?? <span className="text-muted-foreground">Sem resposta</span>}
            </p>
          )
        )}
        {escrita && (
          <p
            className={
              item.escrita?.resultado === 'revisao'
                ? 'text-xs text-foreground'
                : 'text-xs text-muted-foreground'
            }
          >
            {usados.has(item.campoId) ? 'Gravado na ficha agora' : escrita}
          </p>
        )}
        {usavel && (
          <UsarValor
            campo={campoAtual}
            lead={lead}
            onUsado={() => onUsado(item.campoId)}
            rotulo={rotulo}
            valor={item.valor}
          />
        )}
      </AlturaNaTroca>
    </li>
  );
}

function Conteudo({ lead, respostaId, nomePorId }) {
  const respostaQuery = useRespostaDeFormulario(lead.id, respostaId);
  const campos = useCampos().data ?? CAMPOS_VAZIOS;
  const [usados, setUsados] = useState(() => new Set());
  const esperou = useEsperou(respostaQuery.isPending);

  // Um só contêiner nos três estados: a janela cresce quando a resposta chega.
  return (
    <AlturaNaTroca
      chave={respostaQuery.error ? 'erro' : respostaQuery.isPending ? 'carregando' : 'pronta'}
    >
      {respostaQuery.error ? (
        <ApiErrorAlert error={respostaQuery.error} id="resposta-formulario-erro" />
      ) : respostaQuery.isPending ? (
        <div className="grid gap-2" aria-busy="true">
          <LoadingState somenteLeitor label="Carregando resposta…" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : (
        <Resposta
          campos={campos}
          esperou={esperou}
          lead={lead}
          nomePorId={nomePorId}
          onUsado={(campoId) => setUsados((atuais) => new Set(atuais).add(campoId))}
          resposta={respostaQuery.data}
          usados={usados}
        />
      )}
    </AlturaNaTroca>
  );
}

function Resposta({ resposta, lead, campos, nomePorId, usados, onUsado, esperou }) {
  const resumo = resumoDaEscrita(resposta.escrita);
  const apagada = respostasApagadas(lead);

  return (
    <div className={cn('grid max-h-[70vh] gap-4 overflow-y-auto pr-1', esperou && 'flow-aparece')}>
      {apagada && (
        <p className="rounded-lg border border-border bg-surface px-3 py-2 text-sm" role="status">
          {MENSAGEM_RESPOSTAS_APAGADAS}
        </p>
      )}
      <dl className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-[auto_minmax(0,1fr)]">
        <dt className="text-muted-foreground">Respondido em</dt>
        <dd className="tabular-nums">{formatarInstante(resposta.respondidoEm)}</dd>
        <dt className="text-muted-foreground">Quem preencheu</dt>
        <dd>{rotuloDeQuemPreencheu(resposta)}</dd>
        {resumo && (
          <>
            <dt className="text-muted-foreground">Na ficha</dt>
            <dd>{resumo}</dd>
          </>
        )}
        {resposta.origem && (
          <>
            <dt className="text-muted-foreground">Origem</dt>
            <dd className="break-all">
              {[resposta.origem.ip, resposta.origem.navegador].filter(Boolean).join(' · ') || '—'}
            </dd>
          </>
        )}
      </dl>
      {!apagada && (
        <p className="text-xs text-muted-foreground">
          É o que a pessoa declarou. Editar a ficha depois não muda a resposta.
        </p>
      )}

      {resposta.secoes.map((secao, indice) => (
        <section className="grid gap-2" key={indice}>
          {secao.titulo && <h3 className="text-sm font-semibold">{secao.titulo}</h3>}
          <ul className="grid gap-1.5">
            {secao.itens.map((item) => (
              <Item
                apagada={apagada}
                campos={campos}
                item={item}
                key={'pergunta' in item ? `p-${item.pergunta.id}` : item.campoId}
                lead={lead}
                nomePorId={nomePorId}
                onUsado={onUsado}
                usados={usados}
              />
            ))}
          </ul>
        </section>
      ))}

      <div className="grid gap-1">
        <p className="text-xs font-medium text-muted-foreground">
          Termo aceito em{' '}
          <span className="tabular-nums">{formatarInstante(resposta.aceitoEm)}</span>
        </p>
        <p className="rounded-lg border border-border bg-surface px-3 py-2 text-sm whitespace-pre-wrap">
          {resposta.termo}
        </p>
      </div>
    </div>
  );
}

/**
 * Uma resposta de formulário, como foi enviada, na versão que a pessoa viu.
 * Para cada campo do CRM, o que a resposta fez na ficha; o que ficou para
 * revisar com valor diferente pode ser gravado por "Usar este valor".
 *
 * @param {{
 *   lead: import('../../types').Lead,
 *   resposta: { id: string, formulario: { nome: string }, versao: { versao: number } } | null,
 *   nomePorId: Map<string, string>,
 *   onFechar: () => void,
 * }} props aberto enquanto houver `resposta`
 */
export function RespostaDialog({ lead, resposta, nomePorId, onFechar }) {
  return (
    <Dialog onOpenChange={(aberto) => !aberto && onFechar()} open={Boolean(resposta)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {resposta?.formulario.nome}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              v{resposta?.versao.versao}
            </span>
          </DialogTitle>
          <DialogDescription>Resposta recebida pelo link do formulário.</DialogDescription>
        </DialogHeader>
        {resposta && (
          <Conteudo key={resposta.id} lead={lead} nomePorId={nomePorId} respostaId={resposta.id} />
        )}
      </DialogContent>
    </Dialog>
  );
}
