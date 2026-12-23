/**
 * @file Formulário da regra de agendamento AG-06 (S3-A01): antecedência mínima (minutos, horas ou
 * dias), janela máxima futura (dias, ou sem limite) e teto de atendimentos por dia (ou sem
 * limite). Serve à regra da empresa e à exceção de um recurso.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { BarraSalvarConfig } from '@/modules/crm/components/barra-salvar-config';
import { CampoForm } from '@/modules/crm/components/campo-form';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { montarRegra, regraParaOFormulario } from '../../lib/cadastro';
import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';

const R = TEXTOS_CADASTRO.regras;
const UNIDADES = Object.entries(R.unidades).map(([valor, rotulo]) => ({ valor, rotulo }));

/**
 * @param {{
 *   regra: import('../../api/cadastro.api').RegraDeAgendamento,
 *   prefixo: string,
 *   podeEditar: boolean,
 *   pendente: boolean,
 *   erro: unknown,
 *   rotuloSalvar?: string,
 *   rodape?: import('react').ReactNode,
 *   barra?: boolean,
 *   salvaSemMudar?: boolean,
 *   onSalvar: (corpo: import('../../api/cadastro.api').RegraDeAgendamento) => Promise<void>,
 * }} props  monte com `key` para reiniciar o rascunho; `barra`: rodapé "Descartar / Salvar" (tela);
 *   sem ela, só o botão (diálogo). `salvaSemMudar`: enquanto nada muda, fica o botão simples, que
 *   grava os valores como estão (a regra padrão do sistema)
 */
export function FormDaRegra({
  regra,
  prefixo,
  podeEditar,
  pendente,
  erro,
  rotuloSalvar = R.salvar,
  rodape,
  barra = false,
  salvaSemMudar = false,
  onSalvar,
}) {
  const inicial = regraParaOFormulario(regra);
  const [form, setForm] = useState(inicial);
  const [erros, setErros] = useState({});
  const mudou = JSON.stringify(form) !== JSON.stringify(inicial);
  const comBarra = barra && (mudou || !salvaSemMudar);
  const mudar = (campo, valor) => {
    setForm((atual) => ({ ...atual, [campo]: valor }));
    setErros({});
  };

  async function enviar(evento) {
    evento.preventDefault();

    const { erros: invalidos, corpo } = montarRegra(form);

    setErros(invalidos);

    if (!corpo) {
      focusFirstInvalidField(evento.currentTarget, ['minimaValor', 'maximaDias', 'limitePorDia']);

      return;
    }

    await onSalvar(corpo);
  }

  return (
    <Form className="grid min-w-0 gap-4" noValidate onSubmit={enviar}>
      <fieldset className="grid gap-1.5" disabled={!podeEditar}>
        <legend className="mb-1.5 text-sm font-medium">{R.minima}</legend>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 sm:max-w-sm">
          <Input
            aria-describedby={`${prefixo}-minima-ajuda`}
            aria-invalid={erros.minima ? true : undefined}
            aria-label={R.minima}
            inputMode="numeric"
            name="minimaValor"
            onChange={(evento) => mudar('minimaValor', evento.target.value)}
            value={form.minimaValor}
          />
          <SelectSimples
            aria-label={R.unidade}
            onChange={(valor) => mudar('minimaUnidade', valor || 'minutos')}
            opcoes={UNIDADES}
            value={form.minimaUnidade}
          />
        </div>
        <p className="text-xs text-muted-foreground" id={`${prefixo}-minima-ajuda`}>
          {R.minimaAjuda}
        </p>
        {erros.minima && (
          <p className="flow-aparece text-xs text-destructive" role="alert">
            {erros.minima}
          </p>
        )}
      </fieldset>

      <CampoForm
        ajuda={R.maximaAjuda}
        erro={erros.maxima}
        id={`${prefixo}-maxima`}
        label={R.maxima}
      >
        {(controle) => (
          <div className="grid gap-2 sm:max-w-sm">
            <Input
              {...controle}
              disabled={!podeEditar || form.semMaxima}
              inputMode="numeric"
              name="maximaDias"
              onChange={(evento) => mudar('maximaDias', evento.target.value)}
              value={form.semMaxima ? '' : form.maximaDias}
            />
            <Label
              className="min-h-9 cursor-pointer gap-2.5 font-normal pointer-coarse:min-h-11"
              htmlFor={`${prefixo}-sem-maxima`}
            >
              <Checkbox
                checked={form.semMaxima}
                disabled={!podeEditar}
                id={`${prefixo}-sem-maxima`}
                onCheckedChange={(marcado) => {
                  mudar('semMaxima', marcado);

                  if (!marcado && !form.maximaDias) {
                    mudar('maximaDias', '90');
                  }
                }}
              />
              {R.semMaxima}
            </Label>
          </div>
        )}
      </CampoForm>

      <CampoForm
        ajuda={R.limiteAjuda}
        erro={erros.limite}
        id={`${prefixo}-limite`}
        label={R.limite}
      >
        {(controle) => (
          <div className="grid gap-2 sm:max-w-sm">
            <Input
              {...controle}
              disabled={!podeEditar || form.semLimite}
              inputMode="numeric"
              name="limitePorDia"
              onChange={(evento) => mudar('limitePorDia', evento.target.value)}
              value={form.semLimite ? '' : form.limitePorDia}
            />
            <Label
              className="min-h-9 cursor-pointer gap-2.5 font-normal pointer-coarse:min-h-11"
              htmlFor={`${prefixo}-sem-limite`}
            >
              <Checkbox
                checked={form.semLimite}
                disabled={!podeEditar}
                id={`${prefixo}-sem-limite`}
                onCheckedChange={(marcado) => {
                  mudar('semLimite', marcado);

                  if (!marcado && !form.limitePorDia) {
                    mudar('limitePorDia', '10');
                  }
                }}
              />
              {R.semLimite}
            </Label>
          </div>
        )}
      </CampoForm>

      <ApiErrorAlert error={erro} title={R.erroSalvar} />

      {podeEditar && comBarra && (
        <BarraSalvarConfig
          mudou={mudou}
          onDescartar={() => {
            setForm(inicial);
            setErros({});
          }}
          rotuloSalvando={TEXTOS_CADASTRO.salvando}
          rotuloSalvar={rotuloSalvar}
          salvando={pendente}
        />
      )}

      {podeEditar && !comBarra && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {rodape}
          <Button loading={pendente} loadingText={TEXTOS_CADASTRO.salvando} type="submit">
            {rotuloSalvar}
          </Button>
        </div>
      )}
    </Form>
  );
}
