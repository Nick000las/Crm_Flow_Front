/**
 * @file Lista das rotinas do bot com contagem e limites, estado vazio com exemplo pronto, ativar e
 * desativar com desfazer e apagar com confirmação.
 */
import { useState } from 'react';
import { ListChecks, Plus } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { useApagarRotina, useDefinirRotinaAtiva } from '../../hooks/use-rotinas';
import {
  contarAtivas,
  lerErroDaRotina,
  limitesDasRotinas,
  ordenarRotinas,
} from '../../lib/rotinas';
import { EXEMPLO_DE_ROTINA, TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { LinhaDaRotina } from './linha-da-rotina';

/** Exemplo pronto: mostra o que o dono vai ganhar e preenche o assistente com um clique. */
function ExemploPronto({ onUsar, onComecarDoZero }) {
  return (
    <div className="grid gap-4 px-5 py-6">
      <EmptyState
        className="border-0 bg-transparent p-0"
        description={T.vazioDescricao}
        icon={ListChecks}
        title={T.vazioTitulo}
      />
      <section
        aria-label={T.exemploRotulo}
        className="surface-subtle mx-auto grid w-full max-w-xl gap-1.5 p-4 text-sm"
      >
        <p className="eyebrow">{T.exemploRotulo}</p>
        <p className="font-medium text-foreground">{EXEMPLO_DE_ROTINA.titulo}</p>
        <p className="text-muted-foreground">
          <span className="font-medium">{T.quandoUsarRotulo}</span> {EXEMPLO_DE_ROTINA.quandoUsar}
        </p>
        <p className="text-xs whitespace-pre-line text-muted-foreground">
          {EXEMPLO_DE_ROTINA.passos}
        </p>
      </section>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={onUsar} type="button">
          {T.usarExemplo}
        </Button>
        <Button onClick={onComecarDoZero} type="button" variant="outline">
          {T.comecarDoZero}
        </Button>
      </div>
    </div>
  );
}

/**
 * @param {{
 *   rotinas: import('../../api/rotinas.api').Rotina[],
 *   limites: Record<string, number> | undefined,
 *   nomeDasFerramentas: (nome: string) => string,
 *   onNova: () => void,
 *   onUsarExemplo: () => void,
 *   onEditar: (rotina: object) => void,
 *   onAviso: (aviso: { texto: string, acao?: { rotulo: string, aoClicar: () => void } } | null) => void,
 *   onErro: (erro: ReturnType<typeof lerErroDaRotina> | null) => void,
 * }} props
 */
export function ListaDeRotinas({
  rotinas,
  limites,
  nomeDasFerramentas,
  onNova,
  onUsarExemplo,
  onEditar,
  onAviso,
  onErro,
}) {
  const definirAtiva = useDefinirRotinaAtiva();
  const apagar = useApagarRotina();
  const [ocupadaId, setOcupadaId] = useState(null);
  const [apagando, setApagando] = useState(null);
  const l = limitesDasRotinas(limites);
  const ordenadas = ordenarRotinas(rotinas);
  const noLimite = rotinas.length >= l.rotinas;

  /** Liga ou desliga; o aviso oferece "Desfazer" por alguns segundos. */
  async function alternar(rotina, ativa) {
    onErro(null);
    onAviso(null);
    setOcupadaId(rotina.id);

    try {
      await definirAtiva.mutateAsync({ id: rotina.id, ativa });

      onAviso({
        texto: ativa ? T.ativadaAviso(rotina.titulo) : T.desativadaAviso(rotina.titulo),
        acao: { rotulo: T.desfazer, aoClicar: () => desfazer(rotina, !ativa) },
      });
    } catch (error) {
      onErro(lerErroDaRotina(error, limites));
    } finally {
      setOcupadaId(null);
    }
  }

  async function desfazer(rotina, ativa) {
    setOcupadaId(rotina.id);

    try {
      await definirAtiva.mutateAsync({ id: rotina.id, ativa });
      onAviso({ texto: T.desfeitoAviso(rotina.titulo) });
    } catch (error) {
      onErro(lerErroDaRotina(error, limites));
    } finally {
      setOcupadaId(null);
    }
  }

  async function confirmarApagar() {
    await apagar.mutateAsync(apagando.id);
    onAviso({ texto: T.apagadaAviso(apagando.titulo) });
  }

  const botaoNova = (
    <Button disabled={noLimite} onClick={onNova} size="sm" type="button">
      <Plus aria-hidden="true" data-icon="inline-start" />
      {T.novaRotina}
    </Button>
  );

  return (
    <Card as="section" aria-label={T.titulo} className="overflow-hidden p-0" layout="plain">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="text-sm font-semibold text-foreground">{T.titulo}</h3>
          <p className="text-xs text-muted-foreground tabular-nums">
            {T.contagem(rotinas.length, l.rotinas, contarAtivas(rotinas), l.ativas)}
          </p>
        </div>
        {rotinas.length > 0 && botaoNova}
      </div>

      {noLimite && rotinas.length > 0 && (
        <p className="border-b border-border bg-surface/60 px-5 py-2 text-xs text-muted-foreground">
          {T.limiteDeRotinas(l.rotinas)}
        </p>
      )}

      {rotinas.length === 0 ? (
        <ExemploPronto onComecarDoZero={onNova} onUsar={onUsarExemplo} />
      ) : (
        <ul className="divide-y divide-border">
          {ordenadas.map((rotina) => (
            <LinhaDaRotina
              key={rotina.id}
              nomeDasFerramentas={nomeDasFerramentas}
              ocupada={ocupadaId === rotina.id}
              onAlternar={alternar}
              onApagar={setApagando}
              onEditar={onEditar}
              rotina={rotina}
            />
          ))}
        </ul>
      )}

      <ModalPresence>
        {apagando && (
          <ConfirmationDialog
            cancelLabel={T.apagarCancelar}
            confirmLabel={T.apagarConfirmar}
            description={T.apagarDescricao(apagando.titulo)}
            onClose={() => setApagando(null)}
            onConfirm={confirmarApagar}
            pendingLabel={T.apagando}
            title={T.apagarTitulo}
          />
        )}
      </ModalPresence>
    </Card>
  );
}
