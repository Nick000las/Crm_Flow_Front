/**
 * @file Painel "Publicar" dos testes do bot (S2-A16): depois de rodar os casos para publicar, mostra
 * o resumo e decide. Tudo aprovado: confirma e registra, com uma observação opcional. Com reprovado
 * (de ouro ou do dono) a publicação fica bloqueada de vez (S2-AJ11): mostra os casos que barram,
 * o motivo e como corrigir; o dono volta, corrige e roda de novo.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { usePublicarBot } from '../../hooks/use-testes-do-bot';
import {
  casosQueBloqueiam,
  casosQueBloqueiamDoErro,
  decisaoDePublicar,
  estadoDaExecucao,
  execucaoValida,
  LIMITES_DOS_TESTES,
  mensagemDoErroDosTestes,
} from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';
import { CasosQueBloqueiam } from './casos-que-bloqueiam';
import { ResultadoDosTestes } from './resultado-dos-testes';

/**
 * @param {{
 *   execucao: import('../../api/testes-do-bot.api.js').ExecucaoDeTeste | null | undefined,
 *   confirmarAvisos?: boolean,
 *   onFechar: () => void,
 *   onPublicada: () => void,
 *   onRodarDeNovo: () => void,
 * }} props
 */
export function PublicarBot({
  confirmarAvisos = false,
  execucao,
  onFechar,
  onPublicada,
  onRodarDeNovo,
}) {
  const prefixo = useId();
  const publicar = usePublicarBot();
  const [observacao, setObservacao] = useState('');
  const estado = estadoDaExecucao(execucao);
  const decisao = decisaoDePublicar(execucao);
  const bloqueada = decisao.motivo === 'reprovados';
  const velha = estado === 'concluida' && !execucaoValida(execucao);
  const mensagemDoErro = mensagemDoErroDosTestes(publicar.error);
  // O back recusa reprovado com a lista (409 `CASOS_REPROVADOS`); sem erro, a lista sai do resultado.
  const casosDoErro = casosQueBloqueiamDoErro(publicar.error);

  function confirmar() {
    publicar.mutate(
      {
        execucaoId: execucao.id,
        confirmarAvisos,
        observacao: observacao.trim() || null,
      },
      { onSuccess: onPublicada },
    );
  }

  if (estado === 'rodando' || estado === 'nenhuma') {
    return (
      <Card className="grid min-w-0 gap-3 p-5" layout="plain">
        <h3 className="text-sm font-semibold tracking-tight">{T.publicarTitulo}</h3>
        <p className="text-sm text-muted-foreground" role="status">
          {T.publicando}
        </p>
      </Card>
    );
  }

  return (
    <Card className="grid min-w-0 gap-4 p-5" layout="plain">
      <h3 className="text-sm font-semibold tracking-tight">{T.publicarTitulo}</h3>

      <ResultadoDosTestes execucao={execucao} />

      {estado === 'interrompida' && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onFechar} size="sm" variant="outline">
            {T.fechar}
          </Button>
          <Button onClick={onRodarDeNovo} size="sm">
            {T.publicar}
          </Button>
        </div>
      )}

      {estado === 'concluida' && (
        <div className="grid gap-4 border-t border-border pt-4">
          {execucao.total === 0 && (
            <p className="text-sm text-muted-foreground" role="note">
              {T.semCasosParaPublicar}
            </p>
          )}

          {bloqueada ? (
            <CasosQueBloqueiam
              casos={casosQueBloqueiam(execucao.resultados)}
              resumo={T.publicarComReprovados(execucao.reprovados)}
            />
          ) : (
            execucao.total > 0 && (
              <Alert variant="success">
                <p>{T.publicarTudoOk}</p>
              </Alert>
            )
          )}

          {!bloqueada && (
            <div className="grid gap-1.5">
              <Label htmlFor={`${prefixo}-obs`}>{T.observacaoCampo}</Label>
              <Textarea
                aria-describedby={`${prefixo}-obs-ajuda`}
                className="field-sizing-fixed h-16 resize-none"
                id={`${prefixo}-obs`}
                maxLength={LIMITES_DOS_TESTES.observacao}
                onChange={(evento) => setObservacao(evento.target.value)}
                value={observacao}
              />
              <p className="text-xs text-muted-foreground" id={`${prefixo}-obs-ajuda`}>
                {T.observacaoAjuda}
              </p>
            </div>
          )}

          {velha && (
            <Alert variant="warning">
              <p>{T.execucaoDesatualizada}</p>
            </Alert>
          )}
          {mensagemDoErro && casosDoErro.length > 0 && (
            <CasosQueBloqueiam casos={casosDoErro} resumo={mensagemDoErro} />
          )}
          {mensagemDoErro && casosDoErro.length === 0 && (
            <Alert variant="destructive">
              <p>{mensagemDoErro}</p>
            </Alert>
          )}
          {publicar.error && !mensagemDoErro && <ApiErrorAlert error={publicar.error} />}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button disabled={publicar.isPending} onClick={onFechar} size="sm" variant="outline">
              {T.descartarPublicacao}
            </Button>
            {velha ? (
              <Button onClick={onRodarDeNovo} size="sm">
                {T.publicar}
              </Button>
            ) : bloqueada ? null : (
              <Button
                disabled={!decisao.podePublicar}
                loading={publicar.isPending}
                loadingText={T.publicandoAgora}
                onClick={confirmar}
                size="sm"
              >
                {T.confirmarPublicar}
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
