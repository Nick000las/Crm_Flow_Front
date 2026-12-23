/**
 * @file Aba "Expediente" do cadastro da agenda (S3-A01): escolhe o recurso e edita o expediente
 * semanal dele. Trocar de recurso com alterações não salvas pede confirmação.
 */
import { useCallback, useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, FormSkeleton } from '@/components/loading-skeletons';
import { ModalPresence } from '@/components/motion/modal-presence';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Label } from '@/components/ui/label';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { useExpediente } from '../../hooks/use-cadastro';
import { opcoesDeRecursos, ordenarRecursos } from '../../lib/cadastro';
import { TEXTOS_CADASTRO as T } from '../../lib/cadastro-textos';
import { agruparPorDia } from '../../lib/expediente';
import { EditorDeExpediente } from './editor-de-expediente';
import { CabecalhoDaSecao, ErroDaSecao } from './secao-do-cadastro';

const E = T.expediente;

/**
 * @param {{ recursos: object[], podeEditar: boolean, onAviso: (aviso: string) => void }} props
 */
export function AbaExpediente({ recursos, podeEditar, onAviso }) {
  const [escolhido, setEscolhido] = useState('');
  const [sujo, setSujo] = useState(false);
  const [pedido, setPedido] = useState(null);
  const ordenados = ordenarRecursos(recursos);
  const recursoId =
    ordenados.find((recurso) => recurso.id === escolhido)?.id ??
    ordenados.find((recurso) => recurso.ativo)?.id ??
    ordenados[0]?.id ??
    '';
  const expediente = useExpediente(recursoId);
  const salvo = useMemo(
    () => (expediente.data ? agruparPorDia(expediente.data.intervalos) : null),
    [expediente.data],
  );
  const aoMudarSujo = useCallback((valor) => setSujo(valor), []);

  function trocar(id) {
    if (id === recursoId) {
      return;
    }

    if (sujo) {
      setPedido(id);
    } else {
      setEscolhido(id);
    }
  }

  if (recursos.length === 0) {
    return (
      <div className="grid gap-4">
        <CabecalhoDaSecao descricao={E.descricao} titulo={E.titulo} />
        <EmptyState description={E.semRecursos} icon={CalendarClock} title={E.titulo} />
      </div>
    );
  }

  let conteudo;

  if (expediente.error && !expediente.data) {
    conteudo = (
      <ErroDaSecao
        erro={expediente.error}
        onTentar={() => void expediente.refetch()}
        titulo={E.erro}
      />
    );
  } else if (salvo) {
    conteudo = (
      <EditorDeExpediente
        key={recursoId}
        onSalvo={onAviso}
        onSujoChange={aoMudarSujo}
        podeEditar={podeEditar}
        recursoId={recursoId}
        salvo={salvo}
      />
    );
  }

  return (
    <div className="grid gap-4">
      <CabecalhoDaSecao descricao={E.descricao} titulo={E.titulo} />
      <div className="grid max-w-sm gap-1.5">
        <Label htmlFor="expediente-recurso">{E.recurso}</Label>
        <SelectSimples
          id="expediente-recurso"
          onChange={trocar}
          opcoes={opcoesDeRecursos(recursos)}
          placeholder={E.escolher}
          value={recursoId}
        />
      </div>
      <AsyncContent loading={expediente.isPending} skeleton={<FormSkeleton fields={5} />}>
        <TrocaDeConteudo chave={recursoId}>{conteudo}</TrocaDeConteudo>
      </AsyncContent>

      <ModalPresence>
        {pedido && (
          <ConfirmationDialog
            confirmLabel={E.descartar.rotulo}
            description={E.descartar.descricao}
            onClose={() => setPedido(null)}
            onConfirm={() => {
              setSujo(false);
              setEscolhido(pedido);
            }}
            pendingLabel={E.descartar.pendente}
            title={E.descartar.titulo}
          />
        )}
      </ModalPresence>
    </div>
  );
}
