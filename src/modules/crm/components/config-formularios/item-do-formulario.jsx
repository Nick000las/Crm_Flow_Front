/**
 * @file Um item do formulário: campo do CRM (a resposta grava na pessoa) ou pergunta do
 * formulário (a resposta fica só no formulário), marcado de forma visível. `indisponivel`: o
 * campo foi desligado ou removido, e o back recusa salvar.
 */
import { ChevronDown, MessageSquare, Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';

import { CampoForm } from '@/components/campo-form';
import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { SelectSimples } from '@/components/select-simples';
import { TextoCortado } from '@/components/texto-cortado';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

import { ROTULOS_TIPO } from '../../constants';
import { ehPergunta, MENSAGENS_FORMULARIO, OPCOES_POLITICA } from '../../lib/formularios';
import { ControleTravado } from '../controle-travado';
import { BotoesOrdem } from '../ordenavel/botoes-ordem';
import { ItemDaOrdem } from '../ordenavel/itens-da-ordem';
import { PuxadorOrdem } from '../ordenavel/puxador-ordem';
import { useLinhaOrdenavel } from '../ordenavel/use-linha-ordenavel';
import { SeloSensivel } from '../selo-sensivel';

/** Um interruptor com rótulo, no tamanho pequeno da linha. */
function Interruptor({ id, rotulo, checked, disabled = false, onChange, describedBy }) {
  return (
    <div className="flex items-center gap-2">
      <Switch
        aria-describedby={describedBy}
        checked={checked}
        className={disabled ? 'pointer-events-none' : undefined}
        disabled={disabled}
        id={id}
        onCheckedChange={onChange}
        size="sm"
      />
      <Label className="text-xs font-normal" htmlFor={id}>
        {rotulo}
      </Label>
    </div>
  );
}

/**
 * Um item do formulário: campo do CRM (a resposta grava na pessoa) ou pergunta
 * do formulário (a resposta fica só no formulário), marcado pelo ícone. Em uma
 * linha; `aberto` mostra os ajustes dele.
 * `indisponivel`: o campo foi desligado ou removido, e o back recusa salvar.
 *
 * @param {{
 *   item: import('../../lib/formularios').ItemDoFormulario,
 *   campo: import('../../lib/formularios').CampoElegivel | undefined,
 *   rotulo: string,
 *   secao: string,
 *   secoes: { valor: string, rotulo: string }[],
 *   indice: number,
 *   total: number,
 *   indisponivel: boolean,
 *   aberto: boolean,
 *   onAlternar: () => void,
 *   erros: import('../../lib/formularios').ErrosDoItem | undefined,
 *   onAlterar: (mudancas: Record<string, unknown>) => void,
 *   onEditarPergunta: () => void,
 *   onMover: (destino: { secao: string, indice: number }) => void,
 *   onRemover: () => void,
 * }} props
 */
export function ItemDoFormulario({
  item,
  campo,
  rotulo,
  secao,
  secoes,
  indice,
  total,
  indisponivel,
  aberto,
  erros,
  onAlternar,
  onAlterar,
  onEditarPergunta,
  onMover,
  onRemover,
}) {
  const { linha, puxador } = useLinhaOrdenavel(item.chaveLocal, false);
  const pergunta = ehPergunta(item) ? item.pergunta : null;
  const idBase = `formulario-item-${item.chaveLocal.replace(/[^\w-]/g, '-')}`;
  const Icone = pergunta ? MessageSquare : SlidersHorizontal;
  const mensagens = [
    indisponivel ? 'Este campo foi desligado ou removido. Tire-o para salvar.' : null,
    erros?.campo,
    erros?.preencher,
    erros?.pergunta,
    erros?.item,
  ].filter(Boolean);
  const tipo = pergunta?.tipo ?? campo?.tipo;
  const sensivel = pergunta?.sensivel ?? campo?.sensivel;
  // Desligar continua possível: senão o campo que virou sensível travaria o salvar.
  const motivoPreencher =
    campo && !pergunta && campo.podePreencher === false && !item.preencher
      ? MENSAGENS_FORMULARIO.SEM_PREENCHER
      : null;

  return (
    <ItemDaOrdem aria-label={rotulo} id={item.chaveLocal} linha={linha}>
      <div className="pb-1.5">
        <div
          className={cn(
            'rounded-lg border border-border bg-card text-sm transition-colors duration-(--motion-duration-fast)',
            mensagens.length > 0 && 'border-destructive/50',
            linha.className,
          )}
          data-com-erro={mensagens.length > 0 ? '' : undefined}
        >
          <div className="flex items-center gap-1 p-1">
            <PuxadorOrdem {...puxador} rotulo={rotulo} />
            <button
              aria-controls={`${idBase}-ajustes`}
              aria-expanded={aberto}
              className="alvo-de-toque flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md py-1.5 pr-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              onClick={onAlternar}
              type="button"
            >
              <Icone aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex min-w-0 flex-1 flex-col gap-x-3 gap-y-0.5 sm:flex-row sm:items-center">
                <span className="flex min-w-0 items-center gap-1.5">
                  <TextoCortado
                    className={cn(
                      'truncate font-medium',
                      !campo && !pergunta && 'text-muted-foreground',
                    )}
                  >
                    {rotulo}
                  </TextoCortado>
                  {item.obrigatorio && (
                    <>
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                      <span className="sr-only">(obrigatório)</span>
                    </>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground sm:ml-auto">
                  {sensivel && <SeloSensivel />}
                  {tipo && (ROTULOS_TIPO[tipo] ?? tipo)}
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'size-4 shrink-0 text-muted-foreground transition-transform duration-(--motion-duration-fast) motion-reduce:transition-none',
                  aberto && 'rotate-180',
                )}
              />
            </button>
          </div>

          <Recolhivel aberto={mensagens.length > 0}>
            {mensagens.map((mensagem) => (
              <FieldError className="px-3 pb-2" key={mensagem} message={mensagem} />
            ))}
          </Recolhivel>

          <Recolhivel aberto={aberto} id={`${idBase}-ajustes`}>
            <div className="grid gap-4 border-t border-border px-3 py-3">
              <p className="text-xs wrap-anywhere text-muted-foreground">
                {pergunta
                  ? 'Pergunta do formulário: a resposta fica só aqui.'
                  : 'Campo do CRM: a resposta grava no lead.'}
                {pergunta?.ajuda.trim() && ` Texto de apoio: ${pergunta.ajuda}`}
              </p>

              {(campo || pergunta) && (
                <>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                    <Interruptor
                      checked={item.obrigatorio}
                      id={`${idBase}-obrigatorio`}
                      onChange={(obrigatorio) => onAlterar({ obrigatorio })}
                      rotulo="Obrigatório neste formulário"
                    />
                    {pergunta ? (
                      <Interruptor
                        checked={pergunta.sensivel}
                        id={`${idBase}-sensivel`}
                        onChange={(marcado) =>
                          onAlterar({ pergunta: { ...pergunta, sensivel: marcado } })
                        }
                        rotulo="Sensível"
                      />
                    ) : (
                      <ControleTravado
                        motivo={motivoPreencher}
                        motivoId={`${idBase}-preencher-motivo`}
                      >
                        <Interruptor
                          checked={item.preencher}
                          describedBy={motivoPreencher ? `${idBase}-preencher-motivo` : undefined}
                          disabled={Boolean(motivoPreencher)}
                          id={`${idBase}-preencher`}
                          onChange={(preencher) => onAlterar({ preencher })}
                          rotulo="Vem preenchido"
                        />
                      </ControleTravado>
                    )}
                  </div>

                  {(!pergunta || secoes.length > 1) && (
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3">
                      {!pergunta && (
                        <CampoForm id={`${idBase}-politica`} label="Ao responder">
                          {(controle) => (
                            <SelectSimples
                              {...controle}
                              aria-label={`Ao responder ${rotulo}`}
                              onChange={(politica) => politica && onAlterar({ politica })}
                              opcoes={OPCOES_POLITICA}
                              value={item.politica}
                            />
                          )}
                        </CampoForm>
                      )}
                      {secoes.length > 1 && (
                        <CampoForm id={`${idBase}-secao`} label="Seção">
                          {(controle) => (
                            <SelectSimples
                              {...controle}
                              aria-label={`Seção de ${rotulo}`}
                              onChange={(destino) =>
                                destino &&
                                destino !== secao &&
                                onMover({ secao: destino, indice: Infinity })
                              }
                              opcoes={secoes}
                              value={secao}
                            />
                          )}
                        </CampoForm>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-wrap items-center gap-1">
                {pergunta && (
                  <Button onClick={onEditarPergunta} size="sm" type="button" variant="outline">
                    <Pencil aria-hidden="true" />
                    Editar
                    <span className="sr-only"> a pergunta {rotulo}</span>
                  </Button>
                )}
                <BotoesOrdem
                  desabilitado={false}
                  indice={indice}
                  onMover={(_de, para) => onMover({ secao, indice: para })}
                  rotulo={rotulo}
                  total={total}
                />
                <Button
                  className="ml-auto"
                  onClick={onRemover}
                  size="sm"
                  type="button"
                  variant="destructive"
                >
                  <Trash2 aria-hidden="true" />
                  Tirar
                  <span className="sr-only"> {rotulo} do formulário</span>
                </Button>
              </div>
            </div>
          </Recolhivel>
        </div>
      </div>
    </ItemDaOrdem>
  );
}
