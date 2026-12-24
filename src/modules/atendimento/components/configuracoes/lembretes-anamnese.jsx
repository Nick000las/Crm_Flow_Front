/**
 * @file Regras do cartão "Anamnese" da seção Lembretes (S2-B07): a de todos os serviços (a chave fica
 * no cabeçalho do cartão) e as de cada serviço, com o formulário e quantas horas antes.
 */
import { useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { FieldError } from '@/components/field-error';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { useChavesDaLista } from '@/components/motion/use-chaves-da-lista';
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
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative grid min-w-0 content-start gap-1.5">
        <Label htmlFor={`${idBase}-formulario`}>{T.formulario}</Label>
        <NativeSelect
          aria-describedby={erros.formulario ? `${idBase}-formulario-erro` : undefined}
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
      <div className="relative grid min-w-0 content-start gap-1.5">
        <Label htmlFor={`${idBase}-horas`}>{T.antecedencia}</Label>
        <Input
          aria-describedby={
            erros.horas ? `${idBase}-horas-ajuda ${idBase}-horas-erro` : `${idBase}-horas-ajuda`
          }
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

/** A frase sob "Por serviço": o que falta para usar ou o que a regra faz. */
function situacaoPorServico({ servicos, servicosComRegra, livres, padraoAtivo }) {
  if (servicosComRegra.length === 0 && !padraoAtivo) {
    return T.vazio;
  }

  if (servicos.length === 0) {
    return T.semServicos;
  }

  return livres.length === 0 ? T.todosOsServicos : T.porServicoAjuda;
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
  const { chaves, remover } = useChavesDaLista(servicosComRegra.length);
  const nomeDoServico = (servicoId) => servicos.find((s) => s.id === servicoId)?.nome ?? '';
  const livres = servicosLivres(servicos, servicosComRegra);
  const mudarServico = (indice, parte) =>
    onServicos(servicosComRegra.map((item, i) => (i === indice ? { ...item, ...parte } : item)));
  const semFormularios = formularios.length === 0;

  return (
    <div>
      {semFormularios && (
        <p className="surface-subtle mb-4 px-4 py-2.5 text-sm text-muted-foreground" role="note">
          {T.semFormularios}
        </p>
      )}

      <Recolhivel aberto={padrao.ativo} data-anamnese="padrao">
        <div className="pb-4">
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
        </div>
      </Recolhivel>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="grid min-w-0 gap-0.5">
          <h4 className="text-sm leading-tight font-medium">{T.porServico}</h4>
          <p className="text-xs text-muted-foreground">
            {situacaoPorServico({
              servicos,
              servicosComRegra,
              livres,
              padraoAtivo: padrao.ativo,
            })}
          </p>
        </div>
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
      </div>

      <ListaQueAbre ordem={chaves}>
        {servicosComRegra.map((item, indice) => {
          const chave = chaves[indice];
          const idBase = `${prefixo}-servico-${chave}`;
          const nome = nomeDoServico(item.servicoId);
          const erroDoServico = erros[`anamnese.servico.${indice}.servico`];

          return (
            <ItemRecolhivel as="li" data-anamnese="servico" data-item-animado={chave} key={chave}>
              <div className="pt-3">
                <div className="surface-subtle grid min-w-0 gap-3 p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="relative grid min-w-0 flex-1 basis-56 gap-1.5">
                      <Label htmlFor={`${idBase}-servico`}>{T.servico}</Label>
                      <NativeSelect
                        aria-describedby={erroDoServico ? `${idBase}-servico-erro` : undefined}
                        aria-invalid={erroDoServico ? true : undefined}
                        id={`${idBase}-servico`}
                        onChange={(event) =>
                          mudarServico(indice, { servicoId: event.target.value })
                        }
                        value={item.servicoId}
                      >
                        <option value="">{T.servicoVazio}</option>
                        {servicosLivres(servicos, servicosComRegra, item.servicoId).map(
                          (servico) => (
                            <option key={servico.id} value={servico.id}>
                              {servico.nome}
                            </option>
                          ),
                        )}
                      </NativeSelect>
                      <FieldError id={`${idBase}-servico-erro`} message={erroDoServico} />
                    </div>
                    <div className="flex h-9 items-center gap-3 sm:mt-5">
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={`${T.ativoNoServico}: ${nome || indice + 1}`}
                          checked={item.ativo}
                          onCheckedChange={(ativo) => mudarServico(indice, { ativo })}
                        />
                        <span aria-hidden="true" className="text-xs text-muted-foreground">
                          {T.ativoNoServico}
                        </span>
                      </div>
                      <Button
                        aria-label={`${T.removerServico}${nome ? `: ${nome}` : ''}`}
                        onClick={() => {
                          remover(indice);
                          onServicos(servicosComRegra.filter((_, i) => i !== indice));
                        }}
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
                </div>
              </div>
            </ItemRecolhivel>
          );
        })}
      </ListaQueAbre>
      <FieldError id={`${prefixo}-servicos-erro`} message={erros['anamnese.servicos']} />
    </div>
  );
}
