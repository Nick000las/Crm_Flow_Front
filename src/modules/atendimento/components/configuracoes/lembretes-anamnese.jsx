/**
 * @file Bloco "Anamnese antes da consulta" da seção Lembretes (S2-B07): a regra para todos os
 * serviços e as regras por serviço (formulário e quantas horas antes).
 */
import { useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Presenca } from '@/components/motion/presenca';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';

import { servicosLivres } from '../../lib/lembretes';
import { TEXTOS_LEMBRETES } from '../../lib/lembretes-textos';

const T = TEXTOS_LEMBRETES.anamnese;

/** Formulário e horas de uma regra (a do padrão e a de cada serviço usam o mesmo par de campos). */
function CamposDaRegra({ idBase, formularios, formularioId, horas, limites, erros, onChange }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
      <div className="grid content-start gap-1.5">
        <Label htmlFor={`${idBase}-formulario`}>{T.formulario}</Label>
        <NativeSelect
          aria-invalid={erros.formulario ? true : undefined}
          id={`${idBase}-formulario`}
          onChange={(event) => onChange({ formularioId: event.target.value })}
          value={formularioId}
        >
          <option value="">{T.formularioVazio}</option>
          {formularios.map((formulario) => (
            <option key={formulario.id} value={formulario.id}>
              {formulario.nome}
            </option>
          ))}
        </NativeSelect>
        <FieldError id={`${idBase}-formulario-erro`} message={erros.formulario} />
      </div>
      <div className="grid content-start gap-1.5">
        <Label htmlFor={`${idBase}-horas`}>{T.antecedencia}</Label>
        <Input
          aria-describedby={`${idBase}-horas-ajuda`}
          aria-invalid={erros.horas ? true : undefined}
          className="tabular-nums"
          id={`${idBase}-horas`}
          inputMode="numeric"
          max={limites.maximo}
          min={limites.minimo}
          onChange={(event) => onChange({ horas: event.target.value })}
          type="number"
          value={horas}
        />
        <p className="text-xs text-muted-foreground" id={`${idBase}-horas-ajuda`}>
          {T.antecedenciaAjuda(limites.minimo, limites.maximo)}
        </p>
        <FieldError id={`${idBase}-horas-erro`} message={erros.horas} />
      </div>
    </div>
  );
}

/**
 * @param {{
 *   padrao: { ativo: boolean, formularioId: string, horas: string },
 *   servicosComRegra: { servicoId: string, formularioId: string, horas: string, ativo: boolean }[],
 *   formularios: { id: string, nome: string }[],
 *   servicos: { id: string, nome: string }[],
 *   limites: { minimo: number, maximo: number },
 *   erros: Record<string, string>,
 *   onPadrao: (proximo: object) => void,
 *   onServicos: (proximo: object[]) => void,
 * }} props
 */
export function LembretesAnamnese({
  padrao,
  servicosComRegra,
  formularios,
  servicos,
  limites,
  erros,
  onPadrao,
  onServicos,
}) {
  const prefixo = useId();
  const nomeDoServico = (servicoId) => servicos.find((s) => s.id === servicoId)?.nome ?? '';
  const livres = servicosLivres(servicos, servicosComRegra);
  const mudarServico = (indice, parte) =>
    onServicos(servicosComRegra.map((item, i) => (i === indice ? { ...item, ...parte } : item)));
  const semFormularios = formularios.length === 0;

  return (
    <div className="grid gap-4">
      {semFormularios && (
        <p className="surface-subtle px-4 py-3 text-sm text-muted-foreground" role="note">
          {T.semFormularios}
        </p>
      )}

      <div className="surface-subtle grid gap-4 p-4" data-anamnese="padrao">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-0.5">
            <h4 className="text-sm font-medium">{T.padrao}</h4>
            <p className="text-xs text-muted-foreground">{T.padraoAjuda}</p>
          </div>
          <Switch
            aria-label={`${T.ligar}: ${T.padrao}`}
            checked={padrao.ativo}
            onCheckedChange={(ativo) => onPadrao({ ...padrao, ativo })}
          />
        </div>
        <Presenca visivel={padrao.ativo}>
          <CamposDaRegra
            erros={{
              formulario: erros['anamnese.padrao.formulario'],
              horas: erros['anamnese.padrao.horas'],
            }}
            formularioId={padrao.formularioId}
            formularios={formularios}
            horas={padrao.horas}
            idBase={`${prefixo}-padrao`}
            limites={limites}
            onChange={(parte) => onPadrao({ ...padrao, ...parte })}
          />
        </Presenca>
      </div>

      <div className="grid gap-3">
        <div className="grid gap-0.5">
          <h4 className="text-sm font-medium">{T.porServico}</h4>
          <p className="text-xs text-muted-foreground">{T.porServicoAjuda}</p>
        </div>

        {servicosComRegra.length === 0 && (
          <p className="text-xs text-muted-foreground">{T.vazio}</p>
        )}

        <ListaAnimada
          className="grid gap-3"
          ordem={servicosComRegra.map((item, indice) => item.servicoId || `novo-${indice}`)}
        >
          {servicosComRegra.map((item, indice) => {
            const idBase = `${prefixo}-servico-${indice}`;
            const opcoes = servicosLivres(servicos, servicosComRegra, item.servicoId);

            return (
              <li
                className="surface-subtle grid min-w-0 gap-3 p-4"
                data-anamnese="servico"
                data-item-animado={item.servicoId || `novo-${indice}`}
                key={item.servicoId || `novo-${indice}`}
              >
                <div className="flex flex-wrap items-start gap-3">
                  <div className="grid min-w-0 flex-1 basis-56 gap-1.5">
                    <Label htmlFor={`${idBase}-servico`}>{T.servico}</Label>
                    <NativeSelect
                      aria-invalid={erros[`anamnese.servico.${indice}.servico`] ? true : undefined}
                      id={`${idBase}-servico`}
                      onChange={(event) => mudarServico(indice, { servicoId: event.target.value })}
                      value={item.servicoId}
                    >
                      <option value="">{T.servicoVazio}</option>
                      {opcoes.map((servico) => (
                        <option key={servico.id} value={servico.id}>
                          {servico.nome}
                        </option>
                      ))}
                    </NativeSelect>
                    <FieldError
                      id={`${idBase}-servico-erro`}
                      message={erros[`anamnese.servico.${indice}.servico`]}
                    />
                  </div>
                  <div className="flex h-9 items-center gap-3 sm:mt-5">
                    <div className="flex items-center gap-2">
                      <Switch
                        aria-label={`${T.ativoNoServico}: ${nomeDoServico(item.servicoId) || indice + 1}`}
                        checked={item.ativo}
                        onCheckedChange={(ativo) => mudarServico(indice, { ativo })}
                      />
                      <span aria-hidden="true" className="text-xs text-muted-foreground">
                        {T.ativoNoServico}
                      </span>
                    </div>
                    <Button
                      aria-label={`${T.removerServico}${nomeDoServico(item.servicoId) ? `: ${nomeDoServico(item.servicoId)}` : ''}`}
                      onClick={() => onServicos(servicosComRegra.filter((_, i) => i !== indice))}
                      size="icon-sm"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                <CamposDaRegra
                  erros={{
                    formulario: erros[`anamnese.servico.${indice}.formulario`],
                    horas: erros[`anamnese.servico.${indice}.horas`],
                  }}
                  formularioId={item.formularioId}
                  formularios={formularios}
                  horas={item.horas}
                  idBase={idBase}
                  limites={limites}
                  onChange={(parte) => mudarServico(indice, parte)}
                />
              </li>
            );
          })}
        </ListaAnimada>

        <FieldError id={`${prefixo}-servicos-erro`} message={erros['anamnese.servicos']} />

        <div className="flex flex-wrap items-center gap-3">
          <Button
            disabled={livres.length === 0 || semFormularios}
            onClick={() =>
              onServicos([
                ...servicosComRegra,
                {
                  servicoId: '',
                  formularioId: padrao.formularioId || '',
                  horas: padrao.horas,
                  ativo: true,
                },
              ])
            }
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" />
            {T.adicionarServico}
          </Button>
          {servicos.length === 0 && (
            <span className="text-xs text-muted-foreground">{T.semServicos}</span>
          )}
          {servicos.length > 0 && livres.length === 0 && (
            <span className="text-xs text-muted-foreground">{T.todosOsServicos}</span>
          )}
        </div>
      </div>
    </div>
  );
}
