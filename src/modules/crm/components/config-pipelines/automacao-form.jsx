/**
 * @file Atendimento automático: venda ganha no pipeline de origem cria um card aqui. Quem só lê
 * vê uma frase, sem controles.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { BarraSalvarConfig } from '@/components/barra-salvar-config';
import { CampoForm } from '@/components/campo-form';
import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
import { Form } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { getFieldError } from '@/services/api';

import { REGRAS_DONO_ATENDIMENTO, ROTULOS_REGRA_DONO } from '../../constants';
import { useAtualizarPipeline } from '../../hooks/use-pipelines';
import { useRegistrarRascunhoConfig } from '../../hooks/use-rascunho-config';
import { useUsuarios } from '../../hooks/use-usuarios';
import {
  origensDaAutomacao,
  payloadDaAutomacao,
  resumoDaAutomacao,
  statusAbertos,
  valoresDaAutomacao,
} from '../../lib/pipelines';

const OPCOES_REGRA = Object.values(REGRAS_DONO_ATENDIMENTO).map((valor) => ({
  valor,
  rotulo: ROTULOS_REGRA_DONO[valor],
}));
const CAMPOS_DO_SERVIDOR = ['automacao.origemId', 'automacao.statusInicial', 'automacao.donoId'];

/**
 * Atendimento automático: venda ganha no pipeline de origem cria um card aqui.
 * Quem só lê vê uma frase, sem controles.
 *
 * @param {{
 *   pipeline: import('../../api/pipelines.api').Pipeline,
 *   pipelines: import('../../api/pipelines.api').Pipeline[],
 *   podeEditar: boolean,
 *   onAviso: (texto: string | null) => void,
 *   origemFixa?: string,
 *   valoresIniciais?: import('../../lib/pipelines').ValoresAutomacao,
 *   rotuloAtiva?: string,
 *   substitui?: string | null,
 *   bloqueio?: string | null,
 *   seletorDoDestino?: import('react').ReactNode,
 *   desligadaNaoMuda?: boolean,
 * }} props  Desligada, mostra só a chave. `seletorDoDestino`: o funil escolhido na vista da origem;
 *   `desligadaNaoMuda`: esta origem ainda não está ligada, então desligado não há o que salvar  vista da origem (S2-011): `origemFixa` esconde o seletor de origem e a trava, e
 *   `valoresIniciais` começa o rascunho ligado nela; `bloqueio` (outro funil já cria o card para a
 *   mesma origem) impede ligar, e `substitui` avisa que a origem anterior deixa de valer
 */
export function AutomacaoForm({
  pipeline,
  pipelines,
  podeEditar,
  onAviso,
  origemFixa,
  valoresIniciais,
  rotuloAtiva = 'Criar negócio aqui quando uma venda for ganha',
  substitui = null,
  bloqueio = null,
  seletorDoDestino = null,
  desligadaNaoMuda = false,
}) {
  const { usuarios, nomePorId } = useUsuarios();
  const salvar = useAtualizarPipeline();
  const [valores, setValores] = useState(
    () => valoresIniciais ?? valoresDaAutomacao(pipeline.automacao),
  );
  const mudou =
    podeEditar &&
    !(desligadaNaoMuda && !valores.ativa) &&
    JSON.stringify(payloadDaAutomacao(valores)) !==
      JSON.stringify(payloadDaAutomacao(valoresDaAutomacao(pipeline.automacao)));

  useRegistrarRascunhoConfig(mudou);

  if (!podeEditar) {
    return (
      <p className="text-sm text-muted-foreground">
        {resumoDaAutomacao(pipeline, pipelines, nomePorId)}
      </p>
    );
  }

  const idBase = `automacao-${pipeline.id}`;
  const erroDe = (campo) => (salvar.error ? getFieldError(salvar.error, campo) : null);
  const erroSemCampo = salvar.error && !CAMPOS_DO_SERVIDOR.some(erroDe);
  const opcoesDono = usuarios.map((usuario) => ({ valor: usuario.id, rotulo: usuario.nome }));

  function alterar(campo, valor) {
    onAviso(null);
    salvar.reset();
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    salvar.mutate(
      { id: pipeline.id, parcial: { automacao: payloadDaAutomacao(valores) } },
      { onSuccess: () => onAviso('Automação salva.') },
    );
  }

  return (
    <Form className="flex flex-col max-w-md gap-4" noValidate onSubmit={handleSubmit}>
      {/* Sem `gap` entre os dois: o do formulário apareceria antes do painel abrir. */}
      <div>
        <label className="flex items-center gap-2 text-sm" htmlFor={`${idBase}-ativa`}>
          <Switch
            checked={valores.ativa}
            id={`${idBase}-ativa`}
            onCheckedChange={(ativa) => alterar('ativa', ativa)}
          />
          {rotuloAtiva}
        </label>
        <Recolhivel aberto={valores.ativa}>
          <div className="flex flex-col gap-4 pt-4">
            {seletorDoDestino}
            {origemFixa ? (
              <Surge visivel={Boolean(erroDe('automacao.origemId'))}>
                <FieldError className="text-sm" message={erroDe('automacao.origemId')} />
              </Surge>
            ) : (
              <CampoForm
                erro={erroDe('automacao.origemId')}
                id={`${idBase}-origem`}
                label="Funil de origem"
              >
                {(controle) => (
                  <SelectSimples
                    {...controle}
                    onChange={(valor) => alterar('origemId', valor)}
                    opcoes={origensDaAutomacao(pipelines)}
                    value={valores.origemId}
                  />
                )}
              </CampoForm>
            )}

            <Surge visivel={Boolean(substitui)}>
              <p className="text-sm text-muted-foreground">{substitui}</p>
            </Surge>
            <Surge visivel={Boolean(bloqueio)}>
              <FieldError className="text-sm" id={`${idBase}-bloqueio`} message={bloqueio} />
            </Surge>

            <CampoForm
              erro={erroDe('automacao.statusInicial')}
              id={`${idBase}-status`}
              label="Etapa inicial"
            >
              {(controle) => (
                <SelectSimples
                  {...controle}
                  onChange={(valor) => alterar('statusInicial', valor)}
                  opcoes={statusAbertos(pipeline)}
                  value={valores.statusInicial}
                />
              )}
            </CampoForm>

            <div>
              <CampoForm id={`${idBase}-regra`} label="Responsável pelo negócio">
                {(controle) => (
                  <SelectSimples
                    {...controle}
                    onChange={(valor) => alterar('regraDoDono', valor)}
                    opcoes={OPCOES_REGRA}
                    value={valores.regraDoDono}
                  />
                )}
              </CampoForm>
              <Recolhivel aberto={valores.regraDoDono === REGRAS_DONO_ATENDIMENTO.USUARIO}>
                <div className="pt-4">
                  <CampoForm
                    erro={erroDe('automacao.donoId')}
                    id={`${idBase}-dono`}
                    label="Usuário"
                  >
                    {(controle) => (
                      <SelectSimples
                        {...controle}
                        onChange={(valor) => alterar('donoId', valor)}
                        opcoes={opcoesDono}
                        value={valores.donoId}
                      />
                    )}
                  </CampoForm>
                </div>
              </Recolhivel>
            </div>
          </div>
        </Recolhivel>
      </div>

      <Surge gap={4} visivel={Boolean(erroSemCampo)}>
        <ApiErrorAlert
          error={salvar.error}
          id={`${idBase}-erro`}
          title="Não foi possível salvar a automação"
        />
      </Surge>

      <BarraSalvarConfig
        desabilitado={Boolean(bloqueio) && valores.ativa}
        mudou={mudou}
        onDescartar={() => {
          setValores(valoresIniciais ?? valoresDaAutomacao(pipeline.automacao));
          salvar.reset();
          onAviso(null);
        }}
        rotuloSalvar="Salvar automação"
        salvando={salvar.isPending}
      />
    </Form>
  );
}
