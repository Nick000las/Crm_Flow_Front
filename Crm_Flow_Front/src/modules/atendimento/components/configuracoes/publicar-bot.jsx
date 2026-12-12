/**
 * @file Painel "Publicar" dos testes do bot (S2-A16): depois de rodar os casos para publicar, mostra
 * o resumo e decide. Tudo aprovado: confirma e registra. Com reprovado: o dono corrige (volta) ou
 * marca a confirmação explícita e publica mesmo assim, com uma observação que fica registrada.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { usePublicarBot } from '../../hooks/use-testes-do-bot';
import {
  decisaoDePublicar,
  estadoDaExecucao,
  execucaoValida,
  LIMITES_DOS_TESTES,
  mensagemDoErroDosTestes,
} from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';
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
  const [confirmou, setConfirmou] = useState(false);
  const [observacao, setObservacao] = useState('');
  const estado = estadoDaExecucao(execucao);
  const decisao = decisaoDePublicar(execucao, confirmou);
  const velha = estado === 'concluida' && !execucaoValida(execucao);
  const mensagemDoErro = mensagemDoErroDosTestes(publicar.error);

  function confirmar() {
    publicar.mutate(
      {
        execucaoId: execucao.id,
        confirmarReprovados: decisao.precisaConfirmar && confirmou,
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

          {decisao.precisaConfirmar ? (
            <Alert variant="warning">
              <p>{T.publicarComReprovados(execucao.reprovados)}</p>
            </Alert>
          ) : (
            execucao.total > 0 && (
              <Alert variant="success">
                <p>{T.publicarTudoOk}</p>
              </Alert>
            )
          )}

          {decisao.precisaConfirmar && (
            <div className="flex items-start gap-2.5">
              <Checkbox
                checked={confirmou}
                id={`${prefixo}-confirmar`}
                onCheckedChange={(marcado) => setConfirmou(Boolean(marcado))}
              />
              <Label className="leading-snug" htmlFor={`${prefixo}-confirmar`}>
                {T.confirmarReprovadosRotulo}
              </Label>
            </div>
          )}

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

          {velha && (
            <Alert variant="warning">
              <p>{T.execucaoDesatualizada}</p>
            </Alert>
          )}
          {mensagemDoErro && (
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
            ) : (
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
