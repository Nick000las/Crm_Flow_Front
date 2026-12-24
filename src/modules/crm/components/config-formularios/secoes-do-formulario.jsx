/**
 * @file Seções e itens do formulário: campos do CRM e perguntas próprias. Um `DndContext` só,
 * com um `SortableContext` por seção: o item arrasta dentro da seção e para outra. Teclado: o
 * puxador, ↑/↓ e o seletor "Seção".
 */
import { useCallback, useRef, useState } from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { MessageSquarePlus, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { canScrollDragArea, dragBoundsModifier } from '@/lib/drag-bounds';
import { cn } from '@/lib/utils';

import { useCamposConfigurados } from '../../hooks/use-configuracoes-campos';
import { proximaOrdem } from '../../lib/campos-config';
import {
  adicionarItem,
  adicionarPergunta,
  adicionarSecao,
  alterarItem,
  camposDisponiveis,
  editarPergunta,
  moverItem,
  moverSecao,
  removerItem,
  removerSecao,
  renomearSecao,
  rotuloDoItem,
} from '../../lib/formularios';
import { BotaoIcone } from '../botao-icone';
import { DefinicaoDialog } from '../definicao-dialog';
import { BotoesOrdem } from '../ordenavel/botoes-ordem';
import { ItemDaOrdem } from '../ordenavel/itens-da-ordem';
import { useOrdemQueDesliza } from '../ordenavel/use-ordem-que-desliza';
import { ItemDoFormulario } from './item-do-formulario';
import { PerguntaDialog } from './pergunta-dialog';

// Um clique no puxador não deve virar arrasto sem querer.
const DISTANCIA_MINIMA_PX = 4;

/** O "Adicionar pergunta" da primeira seção: o rodapé leva até ele quando falta pergunta. */
export const ID_ADICIONAR_PERGUNTA = 'formulario-adicionar-pergunta';

const PREFIXO_SECAO_VAZIA = 'secao-vazia:';

const INSTRUCOES =
  'Para mover um item, pressione espaço ou Enter no puxador, use as setas e pressione ' +
  'espaço ou Enter de novo para soltar. Esc cancela. O seletor "Seção" de cada item também move.';

const nomeDaSecao = (secao, indice) => secao.titulo.trim() || `Seção ${indice + 1}`;

/**
 * Seção vazia: sem item, não haveria onde soltar.
 *
 * @param {{ chaveLocal: string, children: import('react').ReactNode }} props
 */
function AlvoDaSecaoVazia({ chaveLocal, children }) {
  const { isOver, setNodeRef } = useDroppable({
    id: `${PREFIXO_SECAO_VAZIA}${chaveLocal}`,
    data: { secao: chaveLocal },
  });

  return (
    <div
      className={cn(
        'rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground transition-colors duration-(--motion-duration-fast)',
        isOver && 'border-primary ring-2 ring-primary/20',
      )}
      ref={setNodeRef}
    >
      {children}
    </div>
  );
}

/**
 * Seções e itens do formulário: campos do CRM e perguntas próprias. Um
 * `DndContext` só, com um `SortableContext` por seção: o item arrasta dentro
 * da seção e para outra. Teclado: o puxador, ↑/↓ e o seletor "Seção".
 *
 * @param {{
 *   rascunho: import('../../lib/formularios').RascunhoNoForm,
 *   elegiveis: import('../../lib/formularios').CampoElegivel[],
 *   indisponiveis: Set<string>,
 *   errosPorItem: Record<string, import('../../lib/formularios').ErrosDoItem>,
 *   errosPorSecao: Record<string, string>,
 *   erroDasSecoes: string | null,
 *   onChange: (rascunho: import('../../lib/formularios').RascunhoNoForm) => void,
 * }} props
 */
export function SecoesDoFormulario({
  rascunho,
  elegiveis,
  indisponiveis,
  errosPorItem,
  errosPorSecao,
  erroDasSecoes,
  onChange,
}) {
  const boundary = useRef(null);
  const limitDrag = useCallback((args) => dragBoundsModifier(() => boundary.current)(args), []);
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DISTANCIA_MINIMA_PX } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  // `secao` = criar nela; `chaveLocal` = editar a pergunta.
  const [perguntaAberta, setPerguntaAberta] = useState(null);
  // Um item aberto por vez: a lista continua curta.
  const [abertoId, setAbertoId] = useState(null);
  const [criandoCampo, setCriandoCampo] = useState(false);
  const [avisoCampo, setAvisoCampo] = useState('');
  const camposConfigQuery = useCamposConfigurados();
  const campoPorId = new Map(elegiveis.map((campo) => [campo.id, campo]));
  const disponiveis = camposDisponiveis(elegiveis, rascunho);
  const itens = rascunho.secoes.flatMap((secao) => secao.itens);
  const { deslizar, marcarArraste } = useOrdemQueDesliza(itens.map((item) => item.chaveLocal));
  const opcoesDeSecao = rascunho.secoes.map((secao, indice) => ({
    valor: secao.chaveLocal,
    rotulo: nomeDaSecao(secao, indice),
  }));
  const rotuloDe = (chaveLocal) => {
    const item = itens.find((atual) => atual.chaveLocal === chaveLocal);

    return item ? rotuloDoItem(item, campoPorId) : 'Item';
  };
  const rotuloDoAlvo = (over) => {
    const secao = over.data.current?.secao ?? over.data.current?.sortable?.containerId;
    const indice = rascunho.secoes.findIndex((atual) => atual.chaveLocal === secao);
    const nome = indice >= 0 ? nomeDaSecao(rascunho.secoes[indice], indice) : 'seção';
    const posicao = over.data.current?.sortable?.index;

    return posicao === undefined ? nome : `${nome}, posição ${posicao + 1}`;
  };
  const emEdicao = perguntaAberta?.chaveLocal
    ? itens.find((item) => item.chaveLocal === perguntaAberta.chaveLocal)?.pergunta
    : null;

  function aoSoltar({ active, over }) {
    if (!over || active.id === over.id) {
      return;
    }

    const daSecaoVazia = over.data.current?.secao;
    const sortable = over.data.current?.sortable;
    const destino = daSecaoVazia
      ? { secao: daSecaoVazia, indice: 0 }
      : sortable && { secao: sortable.containerId, indice: sortable.index };

    if (destino) {
      marcarArraste();
      onChange(moverItem(rascunho, String(active.id), destino));
    }
  }

  function confirmarPergunta(pergunta) {
    if (perguntaAberta?.chaveLocal) {
      onChange(editarPergunta(rascunho, perguntaAberta.chaveLocal, pergunta));
    } else if (perguntaAberta?.secao) {
      onChange(adicionarPergunta(rascunho, perguntaAberta.secao, pergunta));
    }
  }

  return (
    <div className="relative flex flex-col gap-4" ref={boundary} data-drag-boundary>
      <DndContext
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `${rotuloDe(active.id)} selecionado.`,
            onDragOver: ({ active, over }) =>
              over
                ? `${rotuloDe(active.id)} sobre ${rotuloDoAlvo(over)}.`
                : `${rotuloDe(active.id)} fora das seções.`,
            onDragEnd: ({ active, over }) =>
              over
                ? `${rotuloDe(active.id)} solto em ${rotuloDoAlvo(over)}.`
                : `${rotuloDe(active.id)} solto.`,
            onDragCancel: ({ active }) =>
              `Movimento cancelado. ${rotuloDe(active.id)} voltou ao lugar.`,
          },
          screenReaderInstructions: { draggable: INSTRUCOES },
        }}
        collisionDetection={closestCenter}
        modifiers={[limitDrag]}
        autoScroll={{ canScroll: (element) => canScrollDragArea(element, boundary.current) }}
        onDragEnd={aoSoltar}
        sensors={sensores}
      >
        <ListaQueAbre
          as="div"
          className="-mb-4"
          ordem={rascunho.secoes.map((secao) => secao.chaveLocal)}
        >
          {rascunho.secoes.map((secao, indiceSecao) => {
            const nome = nomeDaSecao(secao, indiceSecao);
            const idTitulo = `formulario-secao-${secao.chaveLocal}-titulo`;
            const erroDaSecao = errosPorSecao[secao.chaveLocal];

            return (
              <ItemDaOrdem as="div" id={secao.chaveLocal} key={secao.chaveLocal}>
                <div className="pb-4">
                  <section
                    aria-label={nome}
                    className="surface-subtle flex flex-col gap-3 p-3 sm:p-4"
                  >
                    <div className="flex items-center gap-1">
                      <label className="sr-only" htmlFor={idTitulo}>
                        Título da {nome}
                      </label>
                      <Input
                        aria-describedby={erroDaSecao ? `${idTitulo}-erro` : undefined}
                        aria-invalid={erroDaSecao ? true : undefined}
                        className="mr-1 min-w-0 flex-1 bg-background font-medium"
                        id={idTitulo}
                        onChange={(event) =>
                          onChange(renomearSecao(rascunho, secao.chaveLocal, event.target.value))
                        }
                        placeholder="Título da seção (opcional)"
                        value={secao.titulo}
                      />
                      {rascunho.secoes.length > 1 && (
                        <BotoesOrdem
                          desabilitado={false}
                          indice={indiceSecao}
                          onMover={(de, para) => onChange(moverSecao(rascunho, de, para))}
                          rotulo={nome}
                          total={rascunho.secoes.length}
                        />
                      )}
                      <BotaoIcone
                        icone={Trash2}
                        onClick={() => onChange(removerSecao(rascunho, secao.chaveLocal))}
                        rotulo={`Remover ${nome} (os itens saem do formulário)`}
                      />
                    </div>
                    <Surge gap={3} visivel={Boolean(erroDaSecao)}>
                      <FieldError id={`${idTitulo}-erro`} message={erroDaSecao} />
                    </Surge>

                    <SortableContext
                      id={secao.chaveLocal}
                      items={secao.itens.map((item) => item.chaveLocal)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div>
                        <Recolhivel aberto={secao.itens.length === 0}>
                          <AlvoDaSecaoVazia chaveLocal={secao.chaveLocal}>
                            Arraste um item para cá, adicione um campo do CRM ou uma pergunta.
                          </AlvoDaSecaoVazia>
                        </Recolhivel>
                        <ListaQueAbre
                          className="-mb-1.5"
                          deslizar={deslizar}
                          ordem={secao.itens.map((item) => item.chaveLocal)}
                        >
                          {secao.itens.map((item, indice) => (
                            <ItemDoFormulario
                              aberto={abertoId === item.chaveLocal}
                              campo={'campoId' in item ? campoPorId.get(item.campoId) : undefined}
                              erros={errosPorItem[item.chaveLocal]}
                              indice={indice}
                              indisponivel={indisponiveis.has(item.chaveLocal)}
                              item={item}
                              key={item.chaveLocal}
                              onAlterar={(mudancas) =>
                                onChange(alterarItem(rascunho, item.chaveLocal, mudancas))
                              }
                              onAlternar={() =>
                                setAbertoId((atual) =>
                                  atual === item.chaveLocal ? null : item.chaveLocal,
                                )
                              }
                              onEditarPergunta={() =>
                                setPerguntaAberta({ chaveLocal: item.chaveLocal })
                              }
                              onMover={(destino) =>
                                onChange(moverItem(rascunho, item.chaveLocal, destino))
                              }
                              onRemover={() => onChange(removerItem(rascunho, item.chaveLocal))}
                              rotulo={rotuloDoItem(item, campoPorId)}
                              secao={secao.chaveLocal}
                              secoes={opcoesDeSecao}
                              total={secao.itens.length}
                            />
                          ))}
                        </ListaQueAbre>
                      </div>
                    </SortableContext>

                    <div className="flex flex-wrap items-center gap-2">
                      {disponiveis.length > 0 && (
                        <SelectSimples
                          aria-label={`Adicionar campo do CRM em ${nome}`}
                          className="w-full bg-background sm:w-72"
                          onChange={(campoId) => {
                            const campo = campoPorId.get(campoId);

                            if (campo) {
                              onChange(adicionarItem(rascunho, secao.chaveLocal, campo));
                            }
                          }}
                          opcoes={disponiveis.map((campo) => ({
                            valor: campo.id,
                            rotulo: campo.sensivel ? `${campo.label} (sensível)` : campo.label,
                          }))}
                          placeholder="Adicionar campo do CRM…"
                          value=""
                        />
                      )}
                      <Button
                        className="bg-background"
                        id={indiceSecao === 0 ? ID_ADICIONAR_PERGUNTA : undefined}
                        onClick={() => setPerguntaAberta({ secao: secao.chaveLocal })}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        <MessageSquarePlus aria-hidden="true" />
                        Adicionar pergunta
                        <span className="sr-only"> em {nome}</span>
                      </Button>
                    </div>
                  </section>
                </div>
              </ItemDaOrdem>
            );
          })}
        </ListaQueAbre>
      </DndContext>

      <Surge visivel={Boolean(erroDasSecoes)}>
        <FieldError className="text-sm" message={erroDasSecoes} />
      </Surge>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => onChange(adicionarSecao(rascunho))} type="button" variant="outline">
          <Plus aria-hidden="true" />
          Nova seção
        </Button>
        <Button onClick={() => setCriandoCampo(true)} type="button" variant="ghost">
          <SlidersHorizontal aria-hidden="true" />
          Novo campo do CRM
        </Button>
      </div>
      <Surge visivel={disponiveis.length === 0}>
        <p className="text-xs text-muted-foreground">
          Todos os campos do CRM já estão neste formulário. “Novo campo do CRM” cria outro sem sair
          daqui.
        </p>
      </Surge>

      <StatusToast message={avisoCampo} onDismiss={() => setAvisoCampo('')} />

      <PerguntaDialog
        onConfirmar={confirmarPergunta}
        onOpenChange={(aberto) => !aberto && setPerguntaAberta(null)}
        open={Boolean(perguntaAberta)}
        pergunta={emEdicao ?? null}
      />

      <DefinicaoDialog
        definicao={null}
        onOpenChange={setCriandoCampo}
        onSalvo={() => setAvisoCampo('Campo criado e já disponível na lista de campos do CRM.')}
        open={criandoCampo}
        proximaOrdem={proximaOrdem(camposConfigQuery.data ?? [])}
      />
    </div>
  );
}
