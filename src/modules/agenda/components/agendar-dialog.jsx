/**
 * @file "Agendar" na ficha da pessoa (S2-B08): escolhe o serviço, quem atende e um horário livre
 * e cria a reserva CONFIRMADA pela equipe. Opcionalmente (desligado por padrão) move a
 * oportunidade para outra etapa aberta pelo mesmo caminho humano do CRM (`PATCH …/status`), que
 * mantém as regras do back. Se a etapa não mudar, o agendamento fica e a tela avisa.
 */
import { useRef, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { CampoForm } from '@/modules/crm/components/campo-form';
import { SelectSimples } from '@/modules/crm/components/select-simples';
import { toApiError } from '@/services/api';

import { useAgendar, useRecursosDaAgenda, useServicosDaAgenda } from '../hooks/use-reservas';
import { novaChaveDeAgendamento, recursosDoServico, textoDoConflito } from '../lib/agendamentos';
import { TEXTOS_AGENDAMENTOS as T } from '../lib/agendamentos-textos';
import { formatarDuracao } from '../lib/duracao';
import { SeletorDeHorario } from './seletor-de-horario';

const D = T.dialogo;

/**
 * @typedef {{
 *   opcoes: ReturnType<typeof import('../lib/agendamentos').oportunidadesParaMover>,
 *   mover: (oportunidade: object, etapa: string) => Promise<unknown>,
 * }} MoverAoAgendar
 */

/** A escolha opcional de "mover a oportunidade ao agendar". @param {{ mover: MoverAoAgendar, valor: object, onChange: (v: object) => void }} props */
function EscolhaDeEtapa({ mover, valor, onChange }) {
  const { opcoes } = mover;

  if (opcoes.length === 0) {
    return <p className="text-xs text-muted-foreground">{D.moverSemOportunidades}</p>;
  }

  const atual = opcoes.find((item) => item.oportunidade.id === valor.oportunidadeId) ?? opcoes[0];

  return (
    <div className="grid items-start gap-2 sm:grid-cols-2">
      <CampoForm id="agendar-oportunidade" label={D.moverOportunidade}>
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(id) => onChange({ ...valor, oportunidadeId: id, etapa: '' })}
            opcoes={opcoes.map((item) => ({ valor: item.oportunidade.id, rotulo: item.rotulo }))}
            value={atual.oportunidade.id}
          />
        )}
      </CampoForm>
      <CampoForm id="agendar-etapa" label={D.moverEtapa}>
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(etapa) =>
              onChange({ ...valor, oportunidadeId: atual.oportunidade.id, etapa })
            }
            opcoes={atual.etapas}
            placeholder={D.moverEtapaVazia}
            value={valor.etapa}
          />
        )}
      </CampoForm>
    </div>
  );
}

/**
 * @param {{
 *   pessoaId: string,
 *   mover: MoverAoAgendar | null,
 *   onConcluido: (aviso: string) => void,
 * }} props
 */
function FormAgendar({ pessoaId, mover, onConcluido }) {
  const servicos = useServicosDaAgenda();
  const recursos = useRecursosDaAgenda();
  const agendar = useAgendar(pessoaId);
  const chave = useRef(novaChaveDeAgendamento());
  const [servicoId, setServicoId] = useState('');
  const [recursoId, setRecursoId] = useState('');
  const [inicio, setInicio] = useState('');
  const [moverLigado, setMoverLigado] = useState(false);
  const [destino, setDestino] = useState({ oportunidadeId: '', etapa: '' });
  const servico = (servicos.data?.itens ?? []).find((item) => item.id === servicoId);
  const candidatos = recursosDoServico(recursos.data?.itens ?? [], servico);
  const apoioPendente = servicos.isPending || recursos.isPending;
  const apoioComErro = servicos.error ?? recursos.error;
  const oportunidadeEscolhida =
    mover?.opcoes.find((item) => item.oportunidade.id === destino.oportunidadeId) ??
    mover?.opcoes[0];
  const moverCompleto = moverLigado && Boolean(oportunidadeEscolhida) && Boolean(destino.etapa);
  const erro = agendar.error ? toApiError(agendar.error) : null;
  const conflito = textoDoConflito(erro);

  function escolherServico(id) {
    setServicoId(id);
    setRecursoId('');
    setInicio('');
    agendar.reset();

    // Um só recurso atende: já vem escolhido.
    const unico = recursosDoServico(
      recursos.data?.itens ?? [],
      (servicos.data?.itens ?? []).find((item) => item.id === id),
    );

    if (unico.length === 1) {
      setRecursoId(unico[0].id);
    }
  }

  async function confirmar(evento) {
    evento.preventDefault();

    if (!servicoId || !recursoId || !inicio) {
      return;
    }

    try {
      await agendar.mutateAsync({
        recursoId,
        servicoId,
        inicio,
        chaveDeIdempotencia: chave.current,
        // Quem escolheu mover um negócio vincula o horário a ele (S3-A02).
        ...(moverCompleto && { oportunidadeId: oportunidadeEscolhida.oportunidade.id }),
      });
    } catch {
      // O erro aparece no alerta do diálogo; o horário escolhido segue marcado.
      return;
    }

    if (!moverCompleto) {
      onConcluido(D.sucesso);

      return;
    }

    try {
      await mover.mover(oportunidadeEscolhida.oportunidade, destino.etapa);
      onConcluido(D.movidaOk);
    } catch (falha) {
      // O agendamento está feito; só a etapa não mudou. Diz isso (com o motivo do back) em vez
      // de reabrir o horário.
      onConcluido(`${D.moverFalhou} ${toApiError(falha).message}`);
    }
  }

  if (apoioPendente) {
    return <LoadingState label={T.carregando} />;
  }

  if (apoioComErro) {
    return (
      <div className="grid gap-2">
        <ApiErrorAlert error={apoioComErro} title={T.erro} />
        <Button
          className="w-fit"
          onClick={() => {
            void servicos.refetch();
            void recursos.refetch();
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  }

  if ((servicos.data?.itens ?? []).length === 0) {
    return (
      <div className="grid gap-0.5 rounded-lg border border-dashed border-border-strong/70 px-3 py-6 text-center text-sm">
        <p className="font-medium">{D.semServicos}</p>
        <p className="text-xs text-muted-foreground">{D.semServicosAjuda}</p>
      </div>
    );
  }

  return (
    <Form className="grid min-w-0 gap-4" noValidate onSubmit={confirmar}>
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <CampoForm id="agendar-servico" label={D.servico} obrigatorio>
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={escolherServico}
              opcoes={(servicos.data?.itens ?? []).map((item) => ({
                valor: item.id,
                rotulo: `${item.nome} · ${formatarDuracao(item.duracaoMinutos)}`,
              }))}
              placeholder={D.servicoVazio}
              value={servicoId}
            />
          )}
        </CampoForm>
        <CampoForm
          erro={servico && candidatos.length === 0 ? D.semRecursos : null}
          id="agendar-recurso"
          label={D.recurso}
          obrigatorio
        >
          {(controle) => (
            <SelectSimples
              {...controle}
              disabled={!servico || candidatos.length === 0}
              onChange={(id) => {
                setRecursoId(id);
                setInicio('');
                agendar.reset();
              }}
              opcoes={candidatos.map((item) => ({ valor: item.id, rotulo: item.nome }))}
              placeholder={D.recursoVazio}
              value={recursoId}
            />
          )}
        </CampoForm>
      </div>

      <VazioOuLista
        aviso={
          <p className="rounded-lg border border-dashed border-border-strong/70 px-3 py-4 text-center text-xs text-muted-foreground">
            {D.escolhaPrimeiro}
          </p>
        }
        vazio={!(servicoId && recursoId)}
      >
        <SeletorDeHorario
          onChange={(valor) => {
            setInicio(valor);
            agendar.reset();
          }}
          recursoId={recursoId}
          servicoId={servicoId}
          valor={inicio}
        />
      </VazioOuLista>

      {mover && (
        <fieldset className="flow-aparece grid rounded-lg border border-border p-3">
          <legend className="sr-only">{D.mover}</legend>
          <div className="flex items-start gap-2">
            <Checkbox
              checked={moverLigado}
              id="agendar-mover"
              onCheckedChange={(marcado) => setMoverLigado(Boolean(marcado))}
            />
            <div className="grid gap-0.5">
              <Label className="text-sm leading-snug font-medium" htmlFor="agendar-mover">
                {D.mover}
              </Label>
              <p className="text-xs text-muted-foreground">{D.moverAjuda}</p>
            </div>
          </div>
          <Recolhivel aberto={moverLigado}>
            <div className="pt-2">
              <EscolhaDeEtapa mover={mover} onChange={setDestino} valor={destino} />
            </div>
          </Recolhivel>
        </fieldset>
      )}

      {conflito && (
        <Alert variant="warning">
          <p className="text-foreground" role="alert">
            {conflito}
          </p>
        </Alert>
      )}
      {agendar.error && !conflito && (
        <ApiErrorAlert error={agendar.error} title={D.erroAoAgendar} />
      )}

      <DialogFooter>
        <DialogClose
          render={<Button disabled={agendar.isPending} type="button" variant="outline" />}
        >
          {D.cancelar}
        </DialogClose>
        <Button
          disabled={!servicoId || !recursoId || !inicio || (moverLigado && !moverCompleto)}
          loading={agendar.isPending}
          loadingText={D.confirmando}
          type="submit"
        >
          {D.confirmar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   aberto: boolean,
 *   onAbertoChange: (aberto: boolean) => void,
 *   pessoaId: string,
 *   mover?: MoverAoAgendar | null,
 *   onConcluido: (aviso: string) => void,
 * }} props
 */
export function AgendarDialog({ aberto, onAbertoChange, pessoaId, mover = null, onConcluido }) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={aberto}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{D.titulo}</DialogTitle>
          <DialogDescription>{D.descricao}</DialogDescription>
        </DialogHeader>
        {aberto && (
          <FormAgendar
            mover={mover}
            onConcluido={(aviso) => {
              onAbertoChange(false);
              onConcluido(aviso);
            }}
            pessoaId={pessoaId}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
