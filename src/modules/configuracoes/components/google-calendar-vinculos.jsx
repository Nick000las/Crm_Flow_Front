/**
 * @file Lista de recursos da agenda com a escolha do calendário do Google de cada um (salvar e
 * remover vínculo) e o resumo de sincronização com "Tentar de novo" quando há falhas.
 */
import { useEffect, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Presenca } from '@/components/motion/presenca';
import { SelectSimples } from '@/components/select-simples';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import {
  useCalendariosGoogle,
  useDesvincularCalendario,
  useRecursosDaAgenda,
  useReprocessarSincronizacao,
  useVincularCalendario,
} from '../hooks/use-google-calendar';
import {
  linhasDeRecursos,
  opcoesDeCalendario,
  precisaReautorizar,
  textoDeSincronizacao,
  totaisDeSincronizacao,
} from '../lib/google-calendar';

const TIPOS = { profissional: 'Profissional', sala: 'Sala', unidade: 'Unidade' };

function LinhaDoRecurso({ linha, opcoes, onAviso, onErro, onReautorizar }) {
  const [escolha, setEscolha] = useState(null);
  const vincular = useVincularCalendario();
  const desvincular = useDesvincularCalendario();
  const atual = escolha ?? linha.calendarioId;
  const ocupado = vincular.isPending || desvincular.isPending;
  const idSelect = `google-calendario-${linha.recursoId}`;
  const resumo = textoDeSincronizacao({ pendentes: linha.pendentes, falhas: linha.falhas });

  function falhou(error) {
    if (precisaReautorizar(error)) {
      onReautorizar();

      return;
    }

    onErro(error);
  }

  function salvar() {
    onErro(null);

    vincular.mutate(
      { recursoId: linha.recursoId, calendarioId: atual },
      {
        onSuccess: () => {
          setEscolha(null);
          onAviso(`Calendário de ${linha.nome} salvo.`);
        },
        onError: falhou,
      },
    );
  }

  function remover() {
    onErro(null);

    desvincular.mutate(
      { recursoId: linha.recursoId },
      {
        onSuccess: () => {
          setEscolha(null);
          onAviso(`Vínculo de ${linha.nome} removido.`);
        },
        onError: falhou,
      },
    );
  }

  return (
    <li className="grid gap-2 rounded-lg border border-border bg-surface px-3.5 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)_auto] md:items-center">
      <div className="min-w-0">
        <TextoCortado as="label" htmlFor={idSelect} className="block truncate text-sm font-medium">
          {linha.nome}
        </TextoCortado>
        <p className="text-xs text-muted-foreground">
          {TIPOS[linha.tipo] ?? linha.tipo}
          {resumo ? ` · ${resumo}` : ''}
        </p>
      </div>

      <SelectSimples
        id={idSelect}
        value={atual}
        onChange={setEscolha}
        opcoes={opcoes}
        placeholder="Escolha um calendário"
        disabled={ocupado || opcoes.length === 0}
        aria-label={`Calendário do Google de ${linha.nome}`}
      />

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          loading={vincular.isPending}
          disabled={ocupado || !atual || atual === linha.calendarioId}
          onClick={salvar}
          aria-label={`Salvar calendário de ${linha.nome}`}
        >
          Salvar
        </Button>
        <Presenca visivel={linha.vinculado} deslocar={false}>
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={desvincular.isPending}
            disabled={ocupado}
            onClick={remover}
            aria-label={`Remover vínculo de ${linha.nome}`}
          >
            Remover vínculo
          </Button>
        </Presenca>
      </div>
    </li>
  );
}

export function GoogleCalendarVinculos({ user, estado, onAviso, onReautorizar }) {
  const calendarios = useCalendariosGoogle(true);
  const recursos = useRecursosDaAgenda(true);
  const reprocessar = useReprocessarSincronizacao();
  const [erro, setErro] = useState(null);

  const calendariosPedemReautorizar = precisaReautorizar(calendarios.error);

  useEffect(() => {
    if (calendariosPedemReautorizar) {
      onReautorizar();
    }
  }, [calendariosPedemReautorizar, onReautorizar]);

  if (calendarios.isPending || recursos.isPending) {
    return <LoadingState label="Carregando calendários…" />;
  }

  const erroDeLeitura = [calendarios.error, recursos.error].find(
    (item) => item && !precisaReautorizar(item),
  );

  if (erroDeLeitura) {
    return (
      <div className="grid gap-3">
        <ApiErrorAlert error={erroDeLeitura} title="Não foi possível carregar os calendários" />
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => {
            calendarios.refetch();
            recursos.refetch();
          }}
        >
          Tentar de novo
        </Button>
      </div>
    );
  }

  const opcoes = opcoesDeCalendario(calendarios.data?.calendarios);
  const linhas = linhasDeRecursos(recursos.data?.itens, estado.vinculos, user);
  const totais = totaisDeSincronizacao(estado.vinculos);

  return (
    <div className="flow-entra grid gap-3">
      <div>
        <h3 className="text-sm font-medium">Calendário de cada profissional, sala ou unidade</h3>
        <p className="text-xs text-muted-foreground">
          Escolha o calendário do Google de cada um: é nele que lemos os horários ocupados e criamos
          os agendamentos.
        </p>
      </div>

      {linhas.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3.5 py-3 text-sm text-muted-foreground">
          {user?.role === 'OPERADOR'
            ? 'Você ainda não é um profissional da agenda. Peça a quem administra a conta para vincular o seu usuário a um profissional.'
            : 'Ainda não há ninguém ativo na agenda. Cadastre um profissional, sala ou unidade para ligar a um calendário.'}
        </p>
      ) : (
        <ul className="grid gap-2" aria-label="Profissionais, salas e unidades">
          {linhas.map((linha) => (
            <LinhaDoRecurso
              key={linha.recursoId}
              linha={linha}
              opcoes={opcoes}
              onAviso={onAviso}
              onErro={setErro}
              onReautorizar={onReautorizar}
            />
          ))}
        </ul>
      )}

      <ApiErrorAlert error={erro} title="Não foi possível salvar" />

      {totais.falhas > 0 && (
        <Alert variant="warning" className="items-center">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              {textoDeSincronizacao(totais)}. Os agendamentos continuam valendo: o Matiz tenta de
              novo sozinho, ou você pode tentar agora.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={reprocessar.isPending}
              onClick={() =>
                reprocessar.mutate(undefined, {
                  onSuccess: ({ reprocessadas }) =>
                    onAviso(
                      reprocessadas > 0
                        ? `${reprocessadas} sincronizações reenviadas ao Google.`
                        : 'Nada para reenviar agora.',
                    ),
                  onError: setErro,
                })
              }
            >
              Tentar de novo
            </Button>
          </div>
        </Alert>
      )}
      {totais.falhas === 0 && totais.pendentes > 0 && (
        <p className="text-xs text-muted-foreground">{textoDeSincronizacao(totais)}.</p>
      )}
    </div>
  );
}
