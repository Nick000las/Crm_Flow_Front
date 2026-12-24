/**
 * @file Lista das rotinas do bot com contagem e limites, exemplos prontos (vindos do back), ativar e
 * desativar com desfazer e excluir com confirmação.
 */
import { useState } from 'react';
import { ListChecks, Plus } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { useApagarRotina, useDefinirRotinaAtiva } from '../../hooks/use-rotinas';
import { filtrarExemplos, rotuloDoSegmento, segmentosComExemplo } from '../../lib/exemplos';
import {
  contarAtivas,
  lerErroDaRotina,
  limitesDasRotinas,
  ordenarRotinas,
} from '../../lib/rotinas';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { ChipDeFiltro } from '../chip-de-filtro';
import { LinhaDaRotina } from './linha-da-rotina';

/** Um exemplo pronto: o que ele faz em uma frase e o botão que só preenche o formulário. */
function CartaoDoExemplo({ modelo, onUsar }) {
  return (
    <li className="surface-subtle grid content-between gap-3 p-4 text-sm">
      <div className="grid gap-1.5">
        <p className="eyebrow">{T.exemploRotulo}</p>
        <h4 className="font-medium text-foreground">{modelo.titulo}</h4>
        {modelo.segmento && modelo.segmento !== 'generico' && (
          <p className="text-xs font-medium text-muted-foreground">
            {rotuloDoSegmento(modelo.segmento)}
          </p>
        )}
        <p className="text-muted-foreground">
          <span className="font-medium">{T.quandoUsarRotulo}</span> {modelo.quandoUsar}
        </p>
        <p className="text-xs text-muted-foreground">{modelo.explicacao}</p>
      </div>
      <Button
        aria-label={T.usarExemploDe(modelo.titulo)}
        className="w-fit"
        onClick={() => onUsar(modelo)}
        size="sm"
        type="button"
      >
        {T.usarExemplo}
      </Button>
    </li>
  );
}

/** Os exemplos prontos do back: carregando, erro (sem travar o "começar do zero") ou os cartões. */
function ExemplosProntos({ modelos, onUsar }) {
  if (modelos?.isPending) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {T.exemplosCarregando}
      </p>
    );
  }

  if (modelos?.error || !modelos?.data) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.exemplosErro}
      </p>
    );
  }

  return <ExemplosPorSegmento itens={modelos.data.itens} onUsar={onUsar} />;
}

/** Os cartões com o filtro por segmento (clínica, estúdio de tatuagem, qualquer negócio). */
function ExemplosPorSegmento({ itens, onUsar }) {
  const [segmento, setSegmento] = useState('todos');
  const segmentos = segmentosComExemplo(itens);
  const visiveis = filtrarExemplos(itens, segmento);

  return (
    <section aria-label={T.exemplosTitulo} className="grid gap-2">
      <h4 className="text-sm font-semibold">{T.exemplosTitulo}</h4>
      <p className="text-xs text-muted-foreground">{T.exemplosAjuda}</p>
      {segmentos.length > 1 && (
        <div aria-label={T.segmentoRotulo} className="flex flex-wrap gap-1.5" role="group">
          {segmentos.map((item) => (
            <ChipDeFiltro
              ativo={segmento === item.chave}
              key={item.chave}
              onClick={() => setSegmento(item.chave)}
            >
              {item.rotulo}
            </ChipDeFiltro>
          ))}
        </div>
      )}
      <TrocaDeConteudo chave={segmento}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {visiveis.map((modelo) => (
            <CartaoDoExemplo key={modelo.chave} modelo={modelo} onUsar={onUsar} />
          ))}
        </ul>
      </TrocaDeConteudo>
      <p aria-live="polite" className="sr-only" role="status">
        {T.exemplosVisiveis(visiveis.length)}
      </p>
    </section>
  );
}

/** Estado vazio: explica a lista e oferece os exemplos prontos e o "começar do zero". */
function EstadoVazio({ modelos, onUsar, onComecarDoZero }) {
  return (
    <div className="grid gap-4 px-5 py-6">
      <EmptyState
        className="border-0 bg-transparent p-0"
        description={T.vazioDescricao}
        icon={ListChecks}
        title={T.vazioTitulo}
      />
      <ExemplosProntos modelos={modelos} onUsar={onUsar} />
      <div className="flex flex-wrap items-center justify-center gap-2">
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
 *   modelos?: { isPending: boolean, error: unknown, data?: { itens: import('../../api/rotinas.api').ModeloDeRotina[] } },
 *   nomeDasFerramentas: (nome: string) => string,
 *   onNova: () => void,
 *   onUsarExemplo: (modelo: import('../../api/rotinas.api').ModeloDeRotina) => void,
 *   onEditar: (rotina: object) => void,
 *   onEditarDesenho: (rotina: object) => void,
 *   onAviso: (aviso: { texto: string, acao?: { rotulo: string, aoClicar: () => void } } | null) => void,
 *   onErro: (erro: ReturnType<typeof lerErroDaRotina> | null) => void,
 *   exemplosAbertos?: boolean,
 * }} props
 */
export function ListaDeRotinas({
  rotinas,
  limites,
  modelos,
  nomeDasFerramentas,
  onNova,
  onUsarExemplo,
  onEditar,
  onEditarDesenho,
  onAviso,
  onErro,
  exemplosAbertos = false,
}) {
  const definirAtiva = useDefinirRotinaAtiva();
  const apagar = useApagarRotina();
  const [ocupadaId, setOcupadaId] = useState(null);
  const [apagando, setApagando] = useState(null);
  const [verExemplos, setVerExemplos] = useState(exemplosAbertos);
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
          <h3 className="sr-only">{T.titulo}</h3>
          <p className="text-xs text-muted-foreground tabular-nums">
            {T.contagem(rotinas.length, l.rotinas, contarAtivas(rotinas), l.ativas)}
          </p>
        </div>
        <Presenca deslocar={false} visivel={rotinas.length > 0}>
          {botaoNova}
        </Presenca>
      </div>

      <Recolhivel aberto={noLimite && rotinas.length > 0}>
        <p className="border-b border-border bg-surface/60 px-5 py-2 text-xs text-muted-foreground">
          {T.limiteDeRotinas(l.rotinas)}
        </p>
      </Recolhivel>

      <VazioOuLista
        vazio={rotinas.length === 0}
        aviso={<EstadoVazio modelos={modelos} onComecarDoZero={onNova} onUsar={onUsarExemplo} />}
      >
        <ListaQueAbre
          className="divide-y divide-border"
          ordem={ordenadas.map((rotina) => rotina.id)}
        >
          {ordenadas.map((rotina) => (
            <LinhaDaRotina
              key={rotina.id}
              nomeDasFerramentas={nomeDasFerramentas}
              ocupada={ocupadaId === rotina.id}
              onAlternar={alternar}
              onApagar={setApagando}
              onEditar={onEditar}
              onEditarDesenho={onEditarDesenho}
              rotina={rotina}
            />
          ))}
        </ListaQueAbre>
        <Recolhivel aberto={!noLimite}>
          <div className="border-t border-border px-5 py-4">
            <Button
              aria-expanded={verExemplos}
              className="w-fit"
              onClick={() => setVerExemplos((aberto) => !aberto)}
              size="sm"
              type="button"
              variant="ghost"
            >
              {verExemplos ? T.esconderExemplos : T.verExemplos}
            </Button>
            <Recolhivel aberto={verExemplos}>
              <div className="pt-3">
                <ExemplosProntos modelos={modelos} onUsar={onUsarExemplo} />
              </div>
            </Recolhivel>
          </div>
        </Recolhivel>
      </VazioOuLista>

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
