/**
 * @file "Novo agendamento" na tela da agenda (S2-B03): escolhe a pessoa (existente ou cadastrada
 * na hora), o serviço, quem atende e um horário livre, e cria a reserva CONFIRMADA pela equipe. A
 * recusa do C14 (horário que deixou de valer, 409) vira frase com a saída, e a agenda e a lista de
 * horários livres são relidas.
 */
import { useRef, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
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
import { cn } from '@/lib/utils';
import { CampoForm } from '@/modules/crm/components/campo-form';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { useAgendarNaAgenda } from '../hooks/use-quadro';
import { useRecursosDaAgenda, useServicosDaAgenda } from '../hooks/use-reservas';
import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { formatarHora, novaChaveDeAgendamento, recursosDoServico } from '../lib/agendamentos';
import { hojeNoFuso, rotuloCurtoDoDia } from '../lib/calendario';
import { formatarDuracao } from '../lib/duracao';
import { AvisoDeRecusa } from './aviso-de-recusa';
import { EscolherPessoa } from './escolher-pessoa';
import { SeletorDeHorario } from './seletor-de-horario';

const N = T.novoDialogo;
const TEXTOS_APOIO = { carregando: 'Carregando…', tentar: T.tentarDeNovo };

/**
 * @param {{
 *   sugestao: { recursoId?: string, instante?: string } | null,
 *   onConcluido: (aviso: string, reservaId?: string) => void,
 * }} props
 */
function FormNovo({ sugestao, fuso, onConcluido }) {
  const servicos = useServicosDaAgenda();
  const recursos = useRecursosDaAgenda();
  const agendar = useAgendarNaAgenda();
  const chave = useRef(novaChaveDeAgendamento());
  const [pessoa, setPessoa] = useState(null);
  const [servicoId, setServicoId] = useState('');
  const [recursoId, setRecursoId] = useState(sugestao?.recursoId ?? '');
  const [inicio, setInicio] = useState('');
  // A primeira semana de horários parte do dia que a agenda mostra (ou de agora, se for passado).
  const [comecandoEm] = useState(
    () => new Date(Math.max(Date.now(), Date.parse(sugestao?.instante ?? '') || 0)),
  );
  const lista = servicos.data?.itens ?? [];
  const servico = lista.find((item) => item.id === servicoId);
  const todos = recursos.data?.itens ?? [];
  // Antes do serviço, a lista traz todos: o recurso do horário clicado já aparece preenchido.
  const candidatos = servico ? recursosDoServico(todos, servico) : todos.filter((r) => r.ativo);
  const sugerido = todos.find((item) => item.id === sugestao?.recursoId);
  const pendente = servicos.isPending || recursos.isPending;
  const [veioDoEsqueleto] = useState(pendente);
  const erroDeApoio = servicos.error ?? recursos.error;

  function escolherServico(id) {
    const novo = lista.find((item) => item.id === id);
    const atendem = recursosDoServico(recursos.data?.itens ?? [], novo);

    setServicoId(id);
    setInicio('');
    agendar.reset();

    // Mantém o recurso sugerido (clique num horário livre) se ele atende o serviço; um só: já vem.
    setRecursoId(
      atendem.some((item) => item.id === recursoId)
        ? recursoId
        : atendem.length === 1
          ? atendem[0].id
          : '',
    );
  }

  async function confirmar(evento) {
    evento.preventDefault();

    if (!pessoa || !servicoId || !recursoId || !inicio) {
      return;
    }

    try {
      const resposta = await agendar.mutateAsync({
        pessoaId: pessoa.id,
        recursoId,
        servicoId,
        inicio,
        chaveDeIdempotencia: chave.current,
      });

      onConcluido(N.sucesso, resposta?.reserva?.id);
    } catch {
      // O aviso do diálogo diz o que houve; o horário recusado sai da lista ao reler.
      setInicio('');
      // A chave foi usada por uma tentativa que falhou: a próxima é um pedido novo.
      chave.current = novaChaveDeAgendamento();
    }
  }

  if (pendente) {
    return <LoadingState label={TEXTOS_APOIO.carregando} />;
  }

  if (erroDeApoio) {
    return (
      <div className="grid gap-2">
        <ApiErrorAlert error={erroDeApoio} title={T.erro} />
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
          {TEXTOS_APOIO.tentar}
        </Button>
      </div>
    );
  }

  if (lista.length === 0) {
    return (
      <div className="grid gap-0.5 rounded-lg border border-dashed border-border-strong/70 px-3 py-6 text-center text-sm">
        <p className="font-medium">Nenhum serviço ativo na agenda.</p>
        <p className="text-xs text-muted-foreground">
          Cadastre os serviços (nome e duração) e quem os atende na configuração da agenda.
        </p>
      </div>
    );
  }

  return (
    <Form
      className={cn('flex min-w-0 flex-col gap-4', veioDoEsqueleto && 'flow-aparece')}
      noValidate
      onSubmit={confirmar}
    >
      <Recolhivel aberto={Boolean(sugerido && sugestao.instante)} className="-mb-4">
        {sugerido && sugestao.instante && (
          <div className="pb-4">
            <p className="surface-subtle px-3 py-2 text-sm font-medium" data-sugestao="">
              {N.apartirDe(
                sugerido.nome,
                rotuloCurtoDoDia(hojeNoFuso(fuso, new Date(sugestao.instante))),
                formatarHora(sugestao.instante, fuso),
              )}
            </p>
          </div>
        )}
      </Recolhivel>

      <div className="grid gap-1.5">
        <p className="text-sm font-medium">{N.pessoa}</p>
        <EscolherPessoa onChange={setPessoa} pessoa={pessoa} />
      </div>

      <div className="grid items-start gap-3 sm:grid-cols-2">
        <CampoForm id="nova-agenda-servico" label="Serviço" obrigatorio>
          {(controle) => (
            <SelectSimples
              {...controle}
              onChange={escolherServico}
              opcoes={lista.map((item) => ({
                valor: item.id,
                rotulo: `${item.nome} · ${formatarDuracao(item.duracaoMinutos)}`,
              }))}
              placeholder="Escolha o serviço"
              value={servicoId}
            />
          )}
        </CampoForm>
        <CampoForm
          erro={
            servico && candidatos.length === 0
              ? 'Nenhum profissional ou sala ativo atende esse serviço.'
              : null
          }
          id="nova-agenda-recurso"
          label="Quem atende"
          obrigatorio
        >
          {(controle) => (
            <SelectSimples
              {...controle}
              disabled={candidatos.length === 0}
              onChange={(id) => {
                setRecursoId(id);
                setInicio('');
                agendar.reset();
              }}
              opcoes={candidatos.map((item) => ({ valor: item.id, rotulo: item.nome }))}
              placeholder="Escolha quem atende"
              value={recursoId}
            />
          )}
        </CampoForm>
      </div>

      <VazioOuLista
        aviso={
          <p className="rounded-lg border border-dashed border-border-strong/70 px-3 py-4 text-center text-xs text-muted-foreground">
            Escolha o serviço e quem atende para ver os horários livres.
          </p>
        }
        vazio={!(servicoId && recursoId)}
      >
        <SeletorDeHorario
          comecandoEm={comecandoEm}
          key={`${servicoId}-${recursoId}`}
          onChange={(valor) => {
            setInicio(valor);
            agendar.reset();
          }}
          preferido={recursoId === sugestao?.recursoId ? sugestao.instante : null}
          recursoId={recursoId}
          servicoId={servicoId}
          valor={inicio}
        />
      </VazioOuLista>

      <AvisoDeRecusa erro={agendar.error} titulo={N.erro} />

      <DialogFooter>
        <DialogClose
          render={<Button disabled={agendar.isPending} type="button" variant="outline" />}
        >
          {N.cancelar}
        </DialogClose>
        <Button
          disabled={!pessoa || !servicoId || !recursoId || !inicio}
          loading={agendar.isPending}
          loadingText={N.confirmando}
          type="submit"
        >
          {N.confirmar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   aberto: boolean,
 *   sugestao: { recursoId?: string, instante?: string } | null,
 *   onAbertoChange: (aberto: boolean) => void,
 *   onConcluido: (aviso: string, reservaId?: string) => void,
 * }} props
 */
export function NovoAgendamentoDialog({ aberto, sugestao, fuso, onAbertoChange, onConcluido }) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={aberto}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{N.titulo}</DialogTitle>
          <DialogDescription>{N.descricao}</DialogDescription>
        </DialogHeader>
        {aberto && (
          <FormNovo
            onConcluido={(aviso, reservaId) => {
              onAbertoChange(false);
              onConcluido(aviso, reservaId);
            }}
            fuso={fuso}
            sugestao={sugestao}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
