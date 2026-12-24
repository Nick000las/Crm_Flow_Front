/**
 * @file Passo 3 do assistente de rotina: ferramentas permitidas e a autonomia de cada uma. Mostra o
 * que o dono liberou no bot, o que vale na prática e explica que a rotina nunca dá mais permissão.
 */
import { TriangleAlert, Wrench } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { FieldError } from '@/components/field-error';
import { LoadingState } from '@/components/loading-state';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

import {
  alternarFerramenta,
  autonomiaEfetiva,
  autonomiaNaTela,
  autonomiasParaEscolher,
  definirAutonomia,
  ferramentasParaEscolher,
  rotuloDaAutonomia,
} from '../../lib/rotinas';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';

/**
 * @param {{
 *   item: { nome: string, titulo?: string, explicacao?: string, autonomia?: string, sumiu: boolean },
 *   escolhida: { nome: string, autonomia: string } | undefined,
 *   id: string,
 *   onLigar: (ligada: boolean) => void,
 *   onAutonomia: (autonomia: string) => void,
 * }} props
 */
function LinhaDaFerramenta({ item, escolhida, id, onLigar, onAutonomia }) {
  const rotulo = item.titulo || item.nome;
  const doTenant = item.autonomia;
  const explicacao = item.explicacao;

  return (
    <li className="surface-subtle p-3.5">
      <div className="flex items-start gap-3">
        <Checkbox
          checked={Boolean(escolhida)}
          id={id}
          onCheckedChange={(marcado) => onLigar(Boolean(marcado))}
        />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <Label className="leading-snug" htmlFor={id}>
            {rotulo}
          </Label>
          {explicacao && <p className="text-xs text-muted-foreground">{explicacao}</p>}
          {item.sumiu && (
            <p className="text-xs text-destructive" role="alert">
              {T.ferramentaSumiu(item.nome)}
            </p>
          )}
          {!item.sumiu && (
            <p className="text-xs text-muted-foreground">
              {T.autonomiaLiberada(rotuloDaAutonomia(doTenant, item.nome))}
            </p>
          )}
        </div>
        {item.sumiu && (
          <Button onClick={() => onLigar(false)} size="xs" type="button" variant="outline">
            {T.tirarFerramenta(rotulo)}
          </Button>
        )}
      </div>

      <Recolhivel aberto={Boolean(escolhida && !item.sumiu)}>
        {escolhida && !item.sumiu && (
          <div className="grid gap-1.5 pt-2.5 pl-7">
            <Label htmlFor={`${id}-autonomia`}>{T.autonomiaDaRotina}</Label>
            <NativeSelect
              id={`${id}-autonomia`}
              onChange={(evento) => onAutonomia(evento.target.value)}
              value={autonomiaNaTela(item.nome, escolhida.autonomia)}
            >
              {autonomiasParaEscolher(item.nome).map((valor) => (
                <option key={valor} value={valor}>
                  {rotuloDaAutonomia(valor, item.nome)}
                </option>
              ))}
            </NativeSelect>
            <p className="text-xs text-muted-foreground">
              {T.autonomiaNaPratica(
                rotuloDaAutonomia(autonomiaEfetiva(escolhida.autonomia, doTenant), item.nome),
              )}
            </p>
            {doTenant === 'desligado' && (
              <p className="flex items-start gap-1.5 text-xs text-warning">
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                <span>{T.ferramentaBloqueada}</span>
              </p>
            )}
          </div>
        )}
      </Recolhivel>
    </li>
  );
}

/**
 * @param {{
 *   ferramentas: { nome: string, autonomia: string }[],
 *   catalogo: { data?: { itens: object[] }, isPending: boolean, error: unknown, refetch: () => void },
 *   erro?: string,
 *   limite: number,
 *   idDe: (campo: string) => string,
 *   onChange: (ferramentas: { nome: string, autonomia: string }[]) => void,
 * }} props
 */
export function PassoFerramentas({ ferramentas, catalogo, erro, limite, idDe, onChange }) {
  const itens = ferramentasParaEscolher(catalogo.data?.itens ?? [], ferramentas);
  let corpo;

  if (catalogo.error) {
    corpo = (
      <div className="grid gap-2">
        <ApiErrorAlert error={catalogo.error} title={T.ferramentasErro} />
        <Button
          className="w-fit"
          onClick={() => catalogo.refetch()}
          size="sm"
          type="button"
          variant="outline"
        >
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  } else if (catalogo.isPending) {
    corpo = <LoadingState inline label="Carregando as ações…" />;
  } else if (itens.length === 0) {
    corpo = (
      <EmptyState
        description={T.ferramentasVazioDescricao}
        icon={Wrench}
        title={T.ferramentasVazioTitulo}
      />
    );
  } else {
    corpo = (
      <ul className="grid gap-2.5">
        {itens.map((item) => (
          <LinhaDaFerramenta
            escolhida={ferramentas.find((escolhida) => escolhida.nome === item.nome)}
            id={`${idDe('ferramenta')}-${item.nome}`}
            item={item}
            key={item.nome}
            onAutonomia={(autonomia) =>
              onChange(definirAutonomia(ferramentas, item.nome, autonomia))
            }
            onLigar={(ligada) => onChange(alternarFerramenta(ferramentas, item.nome, ligada))}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className="grid gap-4" id={idDe('ferramentas')} tabIndex={-1}>
      <div className="grid gap-1">
        <h4 className="text-sm font-semibold">{T.ferramentasTitulo}</h4>
        <p className="text-sm text-muted-foreground">{T.ferramentasIntro}</p>
        <p className="text-xs text-muted-foreground">{T.ferramentasPiloto}</p>
        <p className="text-xs text-muted-foreground">{T.limiteFerramentas(limite)}</p>
      </div>
      <FieldError id={`${idDe('ferramentas')}-erro`} message={erro} />
      {corpo}
    </div>
  );
}
