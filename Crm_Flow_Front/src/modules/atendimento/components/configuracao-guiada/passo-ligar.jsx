/**
 * @file Último passo da configuração guiada (S2-G10): mostra a conferência da configuração (a
 * mesma do publicar) e só liga o bot sem bloqueio; aviso pede "li os avisos"; passos pulados são
 * lembrados antes de ligar.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import {
  passosPulados,
  podeLigarOBot,
  SITUACAO_DO_PASSO as S,
} from '../../lib/configuracao-guiada';
import { TEXTOS_GUIADA as T } from '../../lib/configuracao-guiada-textos';
import { ConferenciaDaConfiguracao } from '../configuracoes/conferencia-da-configuracao';

/** @param {{ guiada: ReturnType<typeof import('../../hooks/use-configuracao-guiada').useConfiguracaoGuiada> }} props */
export function PassoLigar({ guiada }) {
  const id = useId();
  const [liOsAvisos, setLiOsAvisos] = useState(false);
  const { passos, conferencia, ligar, ehDono } = guiada;
  const ligado = passos.find((passo) => passo.chave === 'ligar')?.situacao === S.CONCLUIDO;
  const dados = conferencia.isFetching ? undefined : conferencia.data;
  const decisao = podeLigarOBot({ passos, conferencia: dados, liOsAvisos, ehDono });
  const pulados = passosPulados(passos).map((passo) => T.passos[passo.chave].titulo);
  const temAviso = (dados?.inconsistencias ?? []).some((item) => item.severidade === 'avisa');

  return (
    <div className="grid gap-4">
      {ligado && <Alert variant="success">{T.ligado}</Alert>}
      {pulados.length > 0 && <Alert variant="warning">{T.pulados(pulados.join(', '))}</Alert>}

      <ConferenciaDaConfiguracao modo="verificar" onFechar={() => {}} />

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
      {ligar.error && <ApiErrorAlert error={ligar.error} title={T.erroLigar} />}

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
