/**
 * @file Desenho do fluxo com `@xyflow/react`: um nó por passo e uma alça por saída. Mover e ligar
 * só quando editável; a lista de passos é a alternativa por teclado.
 */
import '@xyflow/react/dist/style.css';
import './canvas-do-fluxo.css';

import { useState } from 'react';
import { Background, Controls, Handle, Position, ReactFlow } from '@xyflow/react';
import { TriangleAlert } from 'lucide-react';

import { TextoCortado } from '@/components/texto-cortado';
import { cn } from '@/lib/utils';

import { paraXyflow } from '../../lib/fluxo-da-rotina';
import { TEXTOS_FLUXO as T } from '../../lib/fluxo-da-rotina-textos';

function NoDoPasso({ data, selected }) {
  return (
    <div
      className={cn(
        'w-60 rounded-xl border bg-card text-card-foreground shadow-sm',
        selected ? 'border-primary ring-2 ring-ring/40' : 'border-border',
        data.erros > 0 && 'border-destructive',
      )}
    >
      {data.entrada && <Handle position={Position.Top} type="target" />}
      <div className="grid gap-1 px-3 py-2">
        <p className="flex items-center justify-between gap-2 text-xs font-semibold">
          {data.titulo}
          {data.erros > 0 && (
            <span className="flex items-center gap-1 text-destructive">
              <TriangleAlert aria-hidden="true" className="size-3.5" />
              {T.comErro}
            </span>
          )}
        </p>
        <TextoCortado
          as="p"
          quebrarNoToque={false}
          className="line-clamp-2 text-xs text-muted-foreground"
        >
          {data.resumo}
        </TextoCortado>
      </div>
      {data.saidas.length > 0 && (
        <div className="flex border-t border-border">
          {data.saidas.map((saida) => (
            <div className="relative min-w-0 flex-1 px-1 pt-1 pb-2 text-center" key={saida.id}>
              <TextoCortado
                quebrarNoToque={false}
                className="block truncate text-3xs text-muted-foreground"
              >
                {saida.rotulo}
              </TextoCortado>
              <Handle id={saida.id} position={Position.Bottom} type="source" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const TIPOS_DE_NO = { passo: NoDoPasso };

/**
 * @param {{ grafo: object, erros: object, selecionado: string | null, ferramentas: object[],
 *   somenteLeitura: boolean, onSelecionar: (id: string) => void,
 *   onMover: (id: string, posicao: { x: number, y: number }) => void,
 *   onConectar: (de: string, saida: string, para: string) => void }} props
 */
export function CanvasDoFluxo({
  grafo,
  erros,
  selecionado,
  ferramentas,
  somenteLeitura,
  onSelecionar,
  onMover,
  onConectar,
}) {
  // O xyflow devolve medidas e arraste por mudanças; o grafo continua sendo a fonte dos passos.
  const [medidas, setMedidas] = useState({});
  const { nodes, edges } = paraXyflow(grafo, { erros, selecionado, ferramentas });
  const comMedidas = nodes.map((node) => ({ ...node, ...medidas[node.id] }));

  function aoMudar(changes) {
    const proximos = changes.applyTo(comMedidas);

    setMedidas(
      Object.fromEntries(
        proximos.map(({ id, measured, dragging }) => [id, { measured, dragging }]),
      ),
    );

    for (const change of changes.getByType('position')) {
      if (change.position && !somenteLeitura) {
        onMover(change.id, change.position);
      }
    }

    for (const change of changes.getByType('select')) {
      if (change.selected) {
        onSelecionar(change.id);
      }
    }
  }

  return (
    <div
      aria-label={T.canvas}
      className="fluxo-canvas h-[28rem] overflow-hidden rounded-xl border border-border lg:h-[36rem]"
      role="region"
    >
      <ReactFlow
        deleteKeyCode={null}
        edges={edges}
        fitView
        fitViewOptions={{ maxZoom: 1, padding: 0.15 }}
        minZoom={0.2}
        nodeTypes={TIPOS_DE_NO}
        nodes={comMedidas}
        nodesConnectable={!somenteLeitura}
        nodesDraggable={!somenteLeitura}
        onConnect={({ source, sourceHandle, target }) => onConectar(source, sourceHandle, target)}
        onNodeClick={(_, node) => onSelecionar(node.id)}
        onNodesChange={aoMudar}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
