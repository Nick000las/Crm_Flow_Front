/**
 * @file Criar ou editar a regra "Troca de plano e cancelamento" (M9.2).
 */
import { useState } from 'react';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CampoDeSelect } from '@/modules/financeiro/components/campos';

import { useRascunhoDaRegra } from '../hooks/use-rascunho-da-regra';
import { erroPorCampo } from '../lib/assinaturas';
import {
  NOME_DA_REGRA,
  OPCOES_DE_CANCELAMENTO,
  OPCOES_DE_EFEITO,
  REGRA_PADRAO,
  TIPO_CICLO,
} from '../lib/regra-do-ciclo';
import { FormularioDaRegra, RegraEmDialogo } from './regra-em-dialogo';

const SELECTS = [
  { campo: 'upgrade', rotulo: 'Trocar para um plano mais caro', opcoes: OPCOES_DE_EFEITO },
  { campo: 'downgrade', rotulo: 'Trocar para um plano mais barato', opcoes: OPCOES_DE_EFEITO },
  { campo: 'cancelamento', rotulo: 'Cancelar', opcoes: OPCOES_DE_CANCELAMENTO },
];
const CAMPOS = SELECTS.map(({ campo }) => `dados.${campo}`);

function Formulario({ regra, iniciais, onSalva }) {
  const [dados, setDados] = useState(iniciais);
  const salvar = useRascunhoDaRegra(regra, TIPO_CICLO.tipo, NOME_DA_REGRA);
  const erro = erroPorCampo({}, salvar.error);

  function mudar(parcial) {
    setDados((atuais) => ({ ...atuais, ...parcial }));
    salvar.reset();
  }

  return (
    <FormularioDaRegra campos={CAMPOS} ler={() => ({ dados })} onSalva={onSalva} salvar={salvar}>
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
    </FormularioDaRegra>
  );
}

/** @param {{ aberto: { regra?: any } | null, onClose: () => void, onSalva: (regra: any) => void }} props */
export function RegraDoCicloDialog({ aberto, onClose, onSalva }) {
  return (
    <RegraEmDialogo aberto={aberto} iniciais={REGRA_PADRAO} nome={NOME_DA_REGRA} onClose={onClose}>
      {(dados, regra) => <Formulario iniciais={dados} onSalva={onSalva} regra={regra} />}
    </RegraEmDialogo>
  );
}
