/**
 * @file Criar ou editar a regra "Troca de plano e cancelamento" (M9.2). Salvar só grava o rascunho; quem
 * ativa é a prévia.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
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
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CampoDeSelect } from '@/modules/financeiro/components/campos';
import { criarRegra, salvarRascunho } from '@/modules/regras/api/regras.api';
import { DadosDaRegraAtiva } from '@/modules/regras/components/dados-da-regra-ativa';
import { useMutacaoDeRegra } from '@/modules/regras/hooks/use-regras';

import { erroPorCampo } from '../lib/assinaturas';
import {
  NOME_DA_REGRA,
  OPCOES_DE_CANCELAMENTO,
  OPCOES_DE_EFEITO,
  REGRA_PADRAO,
  TIPO_CICLO,
} from '../lib/regra-do-ciclo';

const SELECTS = [
  { campo: 'upgrade', rotulo: 'Trocar para um plano mais caro', opcoes: OPCOES_DE_EFEITO },
  { campo: 'downgrade', rotulo: 'Trocar para um plano mais barato', opcoes: OPCOES_DE_EFEITO },
  { campo: 'cancelamento', rotulo: 'Cancelar', opcoes: OPCOES_DE_CANCELAMENTO },
];

function Formulario({ regra, iniciais, onSalva }) {
  const [dados, setDados] = useState(iniciais);
  const salvar = useMutacaoDeRegra((api, corpo) =>
    regra
      ? salvarRascunho(api, regra.id, corpo)
      : criarRegra(api, { tipo: TIPO_CICLO.tipo, nome: NOME_DA_REGRA, ...corpo }),
  );
  const erro = erroPorCampo({}, salvar.error);

  function mudar(parcial) {
    setDados((atuais) => ({ ...atuais, ...parcial }));
    salvar.reset();
  }

  return (
    <Form
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        if (!salvar.isPending) {
          salvar.mutate({ dados }, { onSuccess: onSalva });
        }
      }}
    >
      {SELECTS.map(({ campo, rotulo, opcoes }) => (
        <CampoDeSelect
          erro={erro(`dados.${campo}`)}
          id={`regra-ciclo-${campo}`}
          key={campo}
          onChange={(valor) => mudar({ [campo]: valor })}
          opcoes={opcoes}
          rotulo={rotulo}
          value={dados[campo]}
        />
      ))}
      <div className="flex items-start gap-2">
        <Switch
          aria-describedby="regra-ciclo-rateio-ajuda"
          checked={dados.rateio}
          id="regra-ciclo-rateio"
          onCheckedChange={(rateio) => mudar({ rateio })}
        />
        <div className="grid gap-0.5">
          <Label htmlFor="regra-ciclo-rateio">Acertar a diferença dos dias que faltam</Label>
          <p className="text-xs text-muted-foreground" id="regra-ciclo-rateio-ajuda">
            Só na troca que vale na hora. O que sobra para o cliente vira crédito, nunca dinheiro.
          </p>
        </div>
      </div>
      <ApiErrorAlert error={salvar.error} title="Não foi possível salvar a regra" />
      <DialogFooter>
        <DialogClose
          render={<Button disabled={salvar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={salvar.isPending} loadingText="Salvando…" type="submit">
          Salvar e ver prévia
        </Button>
      </DialogFooter>
    </Form>
  );
}

/** @param {{ aberto: { regra?: any } | null, onClose: () => void, onSalva: (regra: any) => void }} props */
export function RegraDoCicloDialog({ aberto, onClose, onSalva }) {
  const regra = aberto?.regra;

  return (
    <Dialog onOpenChange={(valor) => !valor && onClose()} open={Boolean(aberto)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{NOME_DA_REGRA}</DialogTitle>
          <DialogDescription>
            {regra?.versaoAtiva
              ? 'A versão ativa segue valendo até você confirmar a prévia da nova.'
              : 'A regra só passa a valer depois que você confirmar a prévia.'}
          </DialogDescription>
        </DialogHeader>
        {aberto &&
          (regra && !regra.rascunho ? (
            <DadosDaRegraAtiva regra={regra}>
              {(dados) => <Formulario iniciais={dados} onSalva={onSalva} regra={regra} />}
            </DadosDaRegraAtiva>
          ) : (
            <Formulario
              iniciais={regra?.rascunho ?? REGRA_PADRAO}
              onSalva={onSalva}
              regra={regra}
            />
          ))}
      </DialogContent>
    </Dialog>
  );
}
