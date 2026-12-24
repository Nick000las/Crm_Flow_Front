/**
 * @file Um dia da semana numa linha compacta, com os turnos lado a lado: o mesmo desenho no
 * expediente da agenda e no horário do atendimento. Quem usa guarda o rascunho e valida.
 */
import { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { Presenca } from '@/components/motion/presenca';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const FIM_DO_DIA = '24:00';
const COPIAR = 'Copiar para…';
const COPIAS = Object.freeze([
  { rotulo: 'Segunda a sexta', dias: [1, 2, 3, 4, 5] },
  { rotulo: 'Sábado e domingo', dias: [6, 0] },
  { rotulo: 'Todos os dias', dias: [0, 1, 2, 3, 4, 5, 6] },
]);

// Quem sai encolhe também na largura, no tempo do `ItemRecolhivel`: o vizinho desliza, não pula.
const ENCOLHE_AO_SAIR =
  '@2xl:transition-[width,max-width] @2xl:duration-(--motion-duration-standard) @2xl:ease-(--motion-ease-standard) motion-reduce:transition-none';

/** Cartão que reúne os dias; a linha se arruma pela largura dele, não pela da janela. */
export function CartaoDosDias({ className, ...props }) {
  return (
    <Card
      className={cn('@container divide-y divide-border overflow-hidden p-0', className)}
      layout="plain"
      {...props}
    />
  );
}

/** Erro que abre o próprio espaço: a linha do dia cresce em vez de pular. */
export function ErroQueAbre({ message, id, className }) {
  return (
    <Recolhivel aberto={Boolean(message)}>
      <FieldError className={cn('animate-none py-1', className)} id={id} message={message} />
    </Recolhivel>
  );
}

/**
 * Conta as vezes em que os turnos deram lugar a outros com horas diferentes (copiar, descartar): aí a
 * lista não anima item a item. Salvar troca só os ids e não conta.
 */
function useTrocaDeTurnos(turnos) {
  const ids = turnos.map(({ id }) => id);
  const horas = turnos.map(({ inicio, fim }) => `${inicio}-${fim}`).join();
  const [vista, setVista] = useState({ ids, horas, versao: 0 });

  if (vista.horas !== horas || vista.ids.join() !== ids.join()) {
    const trocou =
      vista.horas !== horas &&
      ids.length > 0 &&
      vista.ids.length > 0 &&
      !ids.some((id) => vista.ids.includes(id));

    setVista({ ids, horas, versao: vista.versao + (trocou ? 1 : 0) });
  }

  return vista.versao;
}

function CampoDeHora({ id, rotulo, erro, idDoErro, valor, passo, disabled, onChange }) {
  // O campo de hora do navegador não aceita 24:00: vira texto só de leitura.
  const ateOFim = valor === FIM_DO_DIA;

  return (
    <>
      <Label className="sr-only" htmlFor={id}>
        {rotulo}
      </Label>
      <Input
        aria-describedby={erro ? idDoErro : undefined}
        aria-invalid={erro ? true : undefined}
        className={cn(
          'px-2 tabular-nums @5xl:px-2.5 [&::-webkit-calendar-picker-indicator]:ms-1 @max-xs:[&::-webkit-calendar-picker-indicator]:hidden',
          ateOFim && 'flow-aparece',
        )}
        disabled={disabled}
        id={id}
        key={ateOFim ? 'texto' : 'hora'}
        onChange={(evento) => onChange(evento.target.value)}
        readOnly={ateOFim}
        step={passo}
        type={ateOFim ? 'text' : 'time'}
        value={valor}
      />
    </>
  );
}

function Turno({
  turno,
  numero,
  prefixo,
  textos,
  passo,
  disabled,
  podeEditar,
  onMudar,
  onRemover,
}) {
  const id = (campo) => `${prefixo}-${campo}-${turno.id}`;
  const campo = { disabled, erro: turno.erro, idDoErro: id('erro'), passo };

  return (
    <ItemRecolhivel
      as="li"
      className={cn(
        'w-full @2xl:not-inert:w-62 @2xl:not-inert:pointer-coarse:w-70 @5xl:not-inert:w-76 @2xl:inert:w-0',
        ENCOLHE_AO_SAIR,
      )}
    >
      <div className="py-1 @2xl:w-60 @2xl:pointer-coarse:w-68 @5xl:w-72">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-x-2">
          <CampoDeHora
            {...campo}
            id={id('inicio')}
            onChange={(inicio) => onMudar({ inicio })}
            rotulo={textos.inicio(numero)}
            valor={turno.inicio}
          />
          <span aria-hidden="true" className="text-xs text-muted-foreground">
            às
          </span>
          <CampoDeHora
            {...campo}
            id={id('fim')}
            onChange={(fim) => onMudar({ fim })}
            rotulo={textos.fim(numero)}
            valor={turno.fim}
          />
          {podeEditar && (
            <Button
              aria-label={textos.remover(numero)}
              className="-ml-1"
              disabled={disabled}
              onClick={onRemover}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </div>
        <ErroQueAbre id={id('erro')} message={turno.erro} />
      </div>
    </ItemRecolhivel>
  );
}

function Extra({ children }) {
  return (
    <ItemRecolhivel
      as="li"
      className={cn('w-full @2xl:w-auto @2xl:max-w-92 @2xl:inert:max-w-0', ENCOLHE_AO_SAIR)}
    >
      <div className="flex min-h-8 flex-wrap items-center gap-x-4 text-xs text-muted-foreground @2xl:h-11 @2xl:flex-nowrap @2xl:pointer-coarse:h-13 @2xl:pr-4 @2xl:whitespace-nowrap">
        {children}
      </div>
    </ItemRecolhivel>
  );
}

function BotaoCopiar({ nome, disabled, onCopiar }) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              aria-label={`${COPIAR} (${nome})`}
              disabled={disabled}
              render={<Button size="icon" type="button" variant="ghost" />}
            />
          }
        >
          <Copy aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>{COPIAR}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{COPIAR}</DropdownMenuLabel>
          {COPIAS.map(({ rotulo, dias }) => (
            <DropdownMenuItem key={rotulo} onClick={() => onCopiar(dias)}>
              {rotulo}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * @param {{
 *   dia: number,
 *   nome: string,
 *   prefixo: string,
 *   turnos: { id: string, inicio: string, fim: string, erro?: string,
 *     extra?: import('react').ReactNode }[],
 *   textos: { fechado: string, adicionar: string, inicio: (numero: number) => string,
 *     fim: (numero: number) => string, remover: (numero: number) => string },
 *   cauda?: import('react').ReactNode,
 *   limite?: string | null,
 *   passo?: number,
 *   podeEditar?: boolean,
 *   disabled?: boolean,
 *   onAbrir: (aberto: boolean) => void,
 *   onAdicionar: () => void,
 *   onMudar: (id: string, mudanca: { inicio?: string, fim?: string }) => void,
 *   onRemover: (id: string) => void,
 *   onCopiar: (dias: number[]) => void,
 * }} props `extra` vem logo depois do turno (a pausa); `cauda`, depois do último, e fica
 *   montada quando ele muda; `limite`: aviso que trava o "+".
 *   Ids para foco: `prefixo-inicio-<turno>` e `prefixo-adicionar-<dia>`
 */
export function HorarioDoDia({
  dia,
  nome,
  prefixo,
  turnos,
  textos,
  cauda,
  limite = null,
  passo,
  podeEditar = true,
  disabled = false,
  onAbrir,
  onAdicionar,
  onMudar,
  onRemover,
  onCopiar,
}) {
  const aberto = turnos.length > 0;
  const troca = useTrocaDeTurnos(turnos);
  const idNome = `${prefixo}-nome-${dia}`;
  const idChave = `${prefixo}-dia-${dia}`;
  const adicionar = `${textos.adicionar} em ${nome}`;

  return (
    <div
      aria-labelledby={idNome}
      className="relative grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 px-5 py-1.5 @2xl:grid-cols-[10rem_minmax(0,1fr)_auto]"
      data-dia={dia}
      role="group"
    >
      <Label
        className="min-h-11 w-fit @2xl:pointer-coarse:min-h-13 cursor-pointer gap-3 text-sm font-medium"
        htmlFor={idChave}
      >
        <Switch
          checked={aberto}
          disabled={disabled || !podeEditar}
          id={idChave}
          onCheckedChange={onAbrir}
        />
        <span id={idNome}>{nome}</span>
      </Label>

      <TrocaDeConteudo
        chave={troca}
        className="min-w-0 @max-2xl:col-span-2 @max-2xl:row-start-2"
        deslocar={false}
      >
        <ul className="flex flex-wrap items-start @2xl:min-h-11">
          <ListaRecolhivel ids={turnos.map(({ id }) => id)}>
            {turnos.flatMap((turno, indice) => [
              <Turno
                disabled={disabled || !podeEditar}
                key={turno.id}
                numero={indice + 1}
                onMudar={(mudanca) => onMudar(turno.id, mudanca)}
                onRemover={() => onRemover(turno.id)}
                passo={passo}
                podeEditar={podeEditar}
                prefixo={prefixo}
                textos={textos}
                turno={turno}
              />,
              turno.extra && <Extra key={`${turno.id}-extra`}>{turno.extra}</Extra>,
            ])}
            {aberto && cauda && (
              <Extra key="cauda">
                <TrocaDeConteudo
                  chave={turnos.at(-1).id}
                  className="flex flex-wrap items-center gap-x-4 @2xl:flex-nowrap"
                  deslocar={false}
                >
                  {cauda}
                </TrocaDeConteudo>
              </Extra>
            )}
            {!aberto && (
              <ItemRecolhivel
                as="li"
                className="@max-2xl:absolute @max-2xl:top-1.5 @max-2xl:right-19"
                key="fechado"
              >
                <p className="flex h-11 items-center @2xl:pointer-coarse:h-13 @max-xs:sr-only text-sm whitespace-nowrap text-muted-foreground">
                  {textos.fechado}
                </p>
              </ItemRecolhivel>
            )}
          </ListaRecolhivel>
        </ul>
        <Recolhivel aberto={Boolean(limite)}>
          <p className="pb-2 text-xs text-muted-foreground">{limite}</p>
        </Recolhivel>
      </TrocaDeConteudo>

      {podeEditar && (
        <div className="flex min-h-11 items-center @2xl:pointer-coarse:min-h-13 @max-2xl:col-start-2 @max-2xl:row-start-1">
          <Presenca as="span" className="inline-flex" deslocar={false} visivel={aberto}>
            <BotaoCopiar disabled={disabled} nome={nome} onCopiar={onCopiar} />
          </Presenca>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  aria-label={adicionar}
                  disabled={disabled || Boolean(limite)}
                  id={`${prefixo}-adicionar-${dia}`}
                  onClick={onAdicionar}
                  size="icon"
                  type="button"
                  variant="ghost"
                />
              }
            >
              <Plus aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>{textos.adicionar}</TooltipContent>
          </Tooltip>
        </div>
      )}
    </div>
  );
}
