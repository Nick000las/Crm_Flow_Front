/**
 * @file Último passo da configuração guiada (S2-G10): mostra a conferência da configuração (a
 * mesma do publicar) e só liga o bot sem bloqueio nem caso de ouro reprovado; aviso pede "li os
 * avisos"; passos pulados são lembrados antes de ligar. O back confere de novo ao ligar: a recusa
 * (409 `BOT_NAO_PODE_LIGAR`) vira uma mensagem clara com o que bloqueia.
 */
import { useId, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import {
  passosPulados,
  podeLigarOBot,
  recusaDeLigar,
  SITUACAO_DO_PASSO as S,
} from '../../lib/configuracao-guiada';
import { TEXTOS_GUIADA as T } from '../../lib/configuracao-guiada-textos';
import { caminhoDaSecaoAtendimento } from '../../lib/secoes-configuracoes';
import { CasosQueBloqueiam } from '../configuracoes/casos-que-bloqueiam';
import { ConferenciaDaConfiguracao } from '../configuracoes/conferencia-da-configuracao';

/** @param {{ guiada: ReturnType<typeof import('../../hooks/use-configuracao-guiada').useConfiguracaoGuiada> }} props */
export function PassoLigar({ guiada }) {
  const id = useId();
  const [liOsAvisos, setLiOsAvisos] = useState(false);
  const { passos, conferencia, ligar, ehDono, ouroReprovado } = guiada;
  const ligado = passos.find((passo) => passo.chave === 'ligar')?.situacao === S.CONCLUIDO;
  const dados = conferencia.isFetching ? undefined : conferencia.data;
  const decisao = podeLigarOBot({ passos, conferencia: dados, liOsAvisos, ehDono, ouroReprovado });
  const recusa = recusaDeLigar(ligar.error);
  // A lista de ouro vem da recusa do back (a verdade) ou, antes de tentar, da última execução.
  const ouroQueBloqueia = recusa?.casosDeOuro.length ? recusa.casosDeOuro : ouroReprovado;
  const pulados = passosPulados(passos).map((passo) => T.passos[passo.chave].titulo);
  const temAviso = (dados?.inconsistencias ?? []).some((item) => item.severidade === 'avisa');

  return (
    <div className="grid gap-4">
      {ligado && <Alert variant="success">{T.ligado}</Alert>}
      {pulados.length > 0 && <Alert variant="warning">{T.pulados(pulados.join(', '))}</Alert>}

      <ConferenciaDaConfiguracao modo="verificar" onFechar={() => {}} />

      {!ligado && ouroQueBloqueia.length > 0 && (
        <div className="grid gap-2">
          <CasosQueBloqueiam casos={ouroQueBloqueia} resumo={T.recusadoOuro} />
          <div>
            <Link
              className={buttonVariants({ size: 'sm', variant: 'outline' })}
              to={caminhoDaSecaoAtendimento('testes')}
            >
              {T.abrirTestes}
              <ExternalLink aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {temAviso && (
        <div className="flex items-start gap-2.5">
          <Checkbox
            checked={liOsAvisos}
            id={`${id}-li`}
            onCheckedChange={(marcado) => setLiOsAvisos(Boolean(marcado))}
          />
          <Label className="leading-snug" htmlFor={`${id}-li`}>
            {T.liOsAvisos}
          </Label>
        </div>
      )}

      {!decisao.pode && decisao.motivo && !ligado && (
        <p className="text-sm text-muted-foreground" role="note">
          {T.motivo[decisao.motivo]}
        </p>
      )}
      {recusa && (
        <Alert variant="destructive">
          <div className="grid gap-1">
            <p className="font-medium">{T.recusado}</p>
            {recusa.bloqueios > 0 && <p>{T.recusadoBloqueios(recusa.bloqueios)}</p>}
            {recusa.casosDeOuro.length > 0 && <p>{T.recusadoOuroResumo}</p>}
          </div>
        </Alert>
      )}
      {ligar.error && !recusa && <ApiErrorAlert error={ligar.error} title={T.erroLigar} />}

      {!ligado && (
        <div className="flex justify-end">
          <Button
            disabled={!decisao.pode}
            loading={ligar.isPending}
            loadingText={T.ligando}
            onClick={() => ligar.mutate()}
          >
            {T.ligar}
          </Button>
        </div>
      )}
    </div>
  );
}
