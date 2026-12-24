/**
 * @file Criar ou editar uma regra de pontuação **no rascunho**: nada é salvo aqui — o "Salvar"
 * da seção manda tudo (e recalcula os leads).
 */
import { useState } from 'react';
import { CircleAlert } from 'lucide-react';

import { CampoForm } from '@/components/campo-form';
import { Surge } from '@/components/motion/surge';
import { Alert } from '@/components/ui/alert';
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
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

import { SCORE } from '../../constants';
import { validarRegraScore } from '../../lib/score';
import { ListaCondicoes } from '../lista-condicoes';

/**
 * Montado só com o dialog aberto: parte da regra do rascunho. Os erros do
 * último PUT valem até a primeira mudança.
 */
function FormRegraScore({ regra, campos, errosDoServidor, salvando, onSalvar }) {
  const [valores, setValores] = useState(regra);
  const [errosCliente, setErrosCliente] = useState({});
  const [servidor, setServidor] = useState(errosDoServidor ?? {});
  const erroDe = (caminho) => errosCliente[caminho] ?? servidor[caminho] ?? null;

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErrosCliente({});
    setServidor({});
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const erros = validarRegraScore(valores, campos);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    // Recusada, a regra continua aberta com o motivo.
    setServidor(
      (await onSalvar({ ...valores, nome: valores.nome.trim(), pontos: valores.pontos.trim() })) ??
        {},
    );
  }

  const erroGeral = erroDe('regra') ?? erroDe('item');

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <CampoForm erro={erroDe('nome')} id="score-regra-nome" label="Nome da regra" obrigatorio>
          {(controle) => (
            <Input
              {...controle}
              autoFocus

              onChange={(event) => alterar({ nome: event.target.value })}
              placeholder="Ex.: Veio do site"
              value={valores.nome}
            />
          )}
        </CampoForm>
        <CampoForm
          ajuda={`De -${SCORE.PONTOS_MAX} a ${SCORE.PONTOS_MAX}`}
          erro={erroDe('pontos')}
          id="score-regra-pontos"
          label="Pontos"
          obrigatorio
        >
          {(controle) => (
            <Input
              {...controle}
              className="tabular-nums"
              inputMode="numeric"
              onChange={(event) => alterar({ pontos: event.target.value })}
              value={valores.pontos}
            />
          )}
        </CampoForm>
      </div>

      <ListaCondicoes
        campos={campos}
        condicoes={valores.condicoes}
        erroDe={erroDe}
        idBase="score-condicao"
        maximo={SCORE.MAX_CONDICOES}
        onChange={(condicoes) => alterar({ condicoes })}
      />

      <label className="flex items-center gap-2 text-sm" htmlFor="score-regra-ativa">
        <Switch
          checked={valores.ativo}
          id="score-regra-ativa"
          onCheckedChange={(ativo) => alterar({ ativo })}
        />
        Regra ligada
      </label>

      <Surge visivel={Boolean(erroGeral)}>
        <Alert icon={CircleAlert} variant="destructive">
          {erroGeral}
        </Alert>
      </Surge>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button
          disabled={salvando}
          loading={salvando}
          loadingText="Salvando e recalculando…"
          type="submit"
        >
          Salvar regra
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Criar ou editar uma regra de pontuação. "Salvar regra" grava na hora e recalcula os leads.
 *
 * @param {{
 *   regra: import('../../lib/score').RegraScoreNoForm | null,
 *   nova: boolean,
 *   campos: import('../../types').Campo[],
 *   errosDoServidor?: Record<string, string>,
 *   onOpenChange: (open: boolean) => void,
 *   onSalvar: (regra: import('../../lib/score').RegraScoreNoForm) => Promise<Record<string, string> | null>,
 *   salvando: boolean,
 * }} props aberto enquanto houver `regra`
 */
export function RegraScoreDialog({
  regra,
  nova,
  campos,
  errosDoServidor,
  onOpenChange,
  onSalvar,
  salvando,
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={Boolean(regra)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{nova ? 'Nova regra' : 'Editar regra'}</DialogTitle>
          <DialogDescription>
            O lead que atende às condições soma (ou perde) estes pontos. Salvar recalcula os leads.
          </DialogDescription>
        </DialogHeader>
        {regra && (
          <FormRegraScore
            campos={campos}
            errosDoServidor={errosDoServidor}
            key={regra.chaveLocal}
            onSalvar={onSalvar}
            regra={regra}
            salvando={salvando}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
