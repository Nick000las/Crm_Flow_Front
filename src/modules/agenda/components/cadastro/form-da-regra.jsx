/**
 * @file Formulário da regra de agendamento AG-06 (S3-A01): antecedência mínima (minutos, horas ou
 * dias), janela máxima futura (dias, ou sem limite) e teto de atendimentos por dia (ou sem
 * limite). Serve à regra da empresa e à exceção de um recurso.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraSalvarConfig } from '@/components/barra-salvar-config';
import { CampoForm } from '@/components/campo-form';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { SelectSimples } from '@/components/select-simples';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogFooter } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { focusFirstInvalidField } from '@/lib/form-validation';

import { montarRegra, regraParaOFormulario } from '../../lib/cadastro';
import { TEXTOS_CADASTRO } from '../../lib/cadastro-textos';

const R = TEXTOS_CADASTRO.regras;
const UNIDADES = Object.entries(R.unidades).map(([valor, rotulo]) => ({ valor, rotulo }));

function SemLimite({ id, rotulo, marcado, desabilitado, onMudar }) {
  return (
    <Label
      className="min-h-9 w-fit cursor-pointer gap-2.5 font-normal pointer-coarse:min-h-11"
      htmlFor={id}
    >
      <Checkbox checked={marcado} disabled={desabilitado} id={id} onCheckedChange={onMudar} />
      {rotulo}
    </Label>
  );
}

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

  const botoes = (
    <DialogFooter>
      {rodape}
      <Button loading={pendente} loadingText={TEXTOS_CADASTRO.salvando} type="submit">
        {rotuloSalvar}
      </Button>
    </DialogFooter>
  );

  return (
    <Form className="@container flex min-w-0 flex-col gap-4" noValidate onSubmit={enviar}>
      <div className="grid gap-4 @2xl:grid-cols-3 @2xl:gap-6">
        <CampoForm
          ajuda={R.minimaAjuda}
          erro={erros.minima}
          id={`${prefixo}-minima`}
          label={R.minima}
        >
          {(controle) => (
            <div className="grid grid-cols-2 gap-2">
              <Input
                {...controle}
                disabled={!podeEditar}
                inputMode="numeric"
                name="minimaValor"
                onChange={(evento) => mudar('minimaValor', evento.target.value)}
                value={form.minimaValor}
              />
              <SelectSimples
                aria-label={R.unidade}
                disabled={!podeEditar}
                onChange={(valor) => mudar('minimaUnidade', valor || 'minutos')}
                opcoes={UNIDADES}
                value={form.minimaUnidade}
              />
            </div>
          )}
        </CampoForm>

        <div className="grid min-w-0 content-start gap-1">
          <CampoForm
            ajuda={R.maximaAjuda}
            erro={erros.maxima}
            id={`${prefixo}-maxima`}
            label={R.maxima}
          >
            {(controle) => (
              <Input
                {...controle}
                disabled={!podeEditar || form.semMaxima}
                inputMode="numeric"
                name="maximaDias"
                onChange={(evento) => mudar('maximaDias', evento.target.value)}
                placeholder={form.semMaxima ? R.semLimiteNoCampo : undefined}
                value={form.semMaxima ? '' : form.maximaDias}
              />
            )}
          </CampoForm>
          <SemLimite
            desabilitado={!podeEditar}
            id={`${prefixo}-sem-maxima`}
            marcado={form.semMaxima}
            onMudar={(marcado) => {
              mudar('semMaxima', marcado);

              if (!marcado && !form.maximaDias) {
                mudar('maximaDias', '90');
              }
            }}
            rotulo={R.semMaxima}
          />
        </div>

        <div className="grid min-w-0 content-start gap-1">
          <CampoForm
            ajuda={R.limiteAjuda}
            erro={erros.limite}
            id={`${prefixo}-limite`}
            label={R.limite}
          >
            {(controle) => (
              <Input
                {...controle}
                disabled={!podeEditar || form.semLimite}
                inputMode="numeric"
                name="limitePorDia"
                onChange={(evento) => mudar('limitePorDia', evento.target.value)}
                placeholder={form.semLimite ? R.semLimiteNoCampo : undefined}
                value={form.semLimite ? '' : form.limitePorDia}
              />
            )}
          </CampoForm>
          <SemLimite
            desabilitado={!podeEditar}
            id={`${prefixo}-sem-limite`}
            marcado={form.semLimite}
            onMudar={(marcado) => {
              mudar('semLimite', marcado);

              if (!marcado && !form.limitePorDia) {
                mudar('limitePorDia', '10');
              }
            }}
            rotulo={R.semLimite}
          />
        </div>
      </div>

      <ApiErrorAlert error={erro} title={R.erroSalvar} />

      {/* Na janela, fora do recorte: dentro dele o rodapé não ficaria preso à borda. */}
      {podeEditar && !barra && botoes}
      {podeEditar && barra && (
        <AlturaNaTroca chave={String(comBarra)}>
          {comBarra && (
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

          {!comBarra && botoes}
        </AlturaNaTroca>
      )}
    </Form>
  );
}
