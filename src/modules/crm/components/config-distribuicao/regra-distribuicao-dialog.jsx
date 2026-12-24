/**
 * @file Criar ou editar uma regra de distribuição. "Salvar regra" grava na hora.
 */
import { useState } from 'react';
import { CircleAlert } from 'lucide-react';

import { CampoForm } from '@/components/campo-form';
import { Surge } from '@/components/motion/surge';
import { SelectSimples } from '@/components/select-simples';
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

import { DISTRIBUICAO } from '../../constants';
import { validarRegraDistribuicao } from '../../lib/distribuicao';
import { ListaCondicoes } from '../lista-condicoes';

/**
 * Montado só com o dialog aberto: parte da regra do rascunho. Os erros do
 * último PUT valem até a primeira mudança.
 */
function FormRegraDistribuicao({
  regra,
  campos,
  opcoesDestino,
  errosDoServidor,
  salvando,
  onSalvar,
}) {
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

    const erros = validarRegraDistribuicao(valores, campos);

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    // Recusada, a regra continua aberta com o motivo.
    setServidor((await onSalvar({ ...valores, nome: valores.nome.trim() })) ?? {});
  }

  const erroGeral = erroDe('regra') ?? erroDe('id');

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <CampoForm
        erro={erroDe('nome')}
        id="distribuicao-regra-nome"
        label="Nome da regra"
        obrigatorio
      >
        {(controle) => (
          <Input
            {...controle}
            autoFocus

            onChange={(event) => alterar({ nome: event.target.value })}
            placeholder="Ex.: Leads do site"
            value={valores.nome}
          />
        )}
      </CampoForm>

      <ListaCondicoes
        campos={campos}
        condicoes={valores.condicoes}
        erroDe={erroDe}
        idBase="distribuicao-condicao"
        maximo={DISTRIBUICAO.MAX_CONDICOES}
        onChange={(condicoes) => alterar({ condicoes })}
      />

      <CampoForm
        erro={erroDe('destino')}
        id="distribuicao-regra-destino"
        label="Vai para"
        obrigatorio
      >
        {(controle) => (
          <SelectSimples
            {...controle}
            onChange={(destino) => alterar({ destino })}
            opcoes={opcoesDestino}
            placeholder="Escolha um usuário ou grupo"
            value={valores.destino}
          />
        )}
      </CampoForm>

      <label className="flex items-center gap-2 text-sm" htmlFor="distribuicao-regra-ativa">
        <Switch
          checked={valores.ativo}
          id="distribuicao-regra-ativa"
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
        <Button disabled={salvando} loading={salvando} loadingText="Salvando…" type="submit">
          Salvar regra
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Criar ou editar uma regra de distribuição. "Salvar regra" grava na hora.
 *
 * @param {{
 *   regra: import('../../lib/distribuicao').RegraNoForm | null,
 *   nova: boolean,
 *   campos: import('../../types').Campo[],
 *   opcoesDestino: { valor: string, rotulo: string }[],
 *   errosDoServidor?: Record<string, string>,
 *   onOpenChange: (open: boolean) => void,
 *   onSalvar: (regra: import('../../lib/distribuicao').RegraNoForm) => Promise<Record<string, string> | null>,
 *   salvando: boolean,
 * }} props aberto enquanto houver `regra`; `onSalvar` grava na hora e devolve os erros da regra, ou `null`
 */
export function RegraDistribuicaoDialog({
  regra,
  nova,
  campos,
  opcoesDestino,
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
            Quem recebe os leads novos que atendem às condições.
          </DialogDescription>
        </DialogHeader>
        {regra && (
          <FormRegraDistribuicao
            campos={campos}
            errosDoServidor={errosDoServidor}
            key={regra.chaveLocal}
            onSalvar={onSalvar}
            opcoesDestino={opcoesDestino}
            regra={regra}
            salvando={salvando}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
