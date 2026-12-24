/**
 * @file Uma ação do bot em "O que o bot pode fazer" (S2-A08, S3-A07): título, o nível num seletor e, no
 * "?" ao lado do nome, a explicação, os casos que sempre pedem aprovação e quanto o bot acertou. Avisos
 * que pedem uma atitude do dono (liberar no CRM, definir o teto de desconto) ficam sempre à vista.
 */
import { useId, useState } from 'react';
import { CircleHelp, TriangleAlert } from 'lucide-react';

import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';

import {
  ACESSO_AO_CRM,
  ehAssunto,
  estaBloqueadaPorDesconto,
  nivelNaTela,
  opcoesDaAcao,
  semTetoParaFazerSozinho,
  textoDoTeto,
} from '../../lib/autonomia';
import { TEXTOS_AUTONOMIA as T } from '../../lib/autonomia-textos';
import { TaxaDeAprovacao } from './taxa-de-aprovacao';

/** Um aviso na linha com a ação que resolve. */
function Aviso({ texto, rotulo, carregando = false, aoClicar }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-warning" role="note">
      <span className="flex min-w-0 items-start gap-2">
        <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
        <span className="min-w-0">{texto}</span>
      </span>
      {aoClicar && (
        <Button
          loading={carregando}
          loadingText={T.crmLiberando}
          onClick={aoClicar}
          size="xs"
          type="button"
          variant="outline"
        >
          {rotulo}
        </Button>
      )}
    </p>
  );
}

/**
 * @param {{
 *   item: import('../../api/autonomia.api').FerramentaDeAutonomia,
 *   acessoAoCrm?: string,
 *   liberando?: boolean,
 *   somenteLeitura?: boolean,
 *   onEscolher: (nome: string, autonomia: string, anterior: string) => void,
 *   onIrParaTeto: () => void,
 *   onLiberarNoCrm: (item: object) => void,
 *   metrica?: import('../../api/autonomia.api').MetricaDeAprovacao | null,
 * }} props `acessoAoCrm`: se a ação também depende de uma chave do CRM (`acessoDaAcaoAoCrm`).
 */
export function LinhaDeAcaoAutonomia({
  item,
  acessoAoCrm = ACESSO_AO_CRM.OK,
  liberando = false,
  somenteLeitura = false,
  onEscolher,
  onIrParaTeto,
  onLiberarNoCrm,
  metrica = null,
}) {
  const id = useId();
  const [explicando, setExplicando] = useState(false);
  const semTeto = estaBloqueadaPorDesconto(item);
  const assuntoSemTeto = semTetoParaFazerSozinho(item);
  const motivoDoTeto = semTeto ? null : textoDoTeto(item);

  return (
    <li className="grid min-w-0 gap-2 px-5 py-3.5" data-acao={item.nome}>
      <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_15rem] sm:items-center">
        <div className="flex min-w-0 items-center gap-1">
          <h4 className="min-w-0 text-sm font-medium break-words">{item.titulo}</h4>
          <Button
            aria-controls={`${id}-explicacao`}
            aria-expanded={explicando}
            aria-label={`${T.oQueFaz}: ${item.titulo}`}
            className="shrink-0 text-muted-foreground pointer-coarse:size-11"
            onClick={() => setExplicando((aberta) => !aberta)}
            size="icon-xs"
            title={T.oQueFaz}
            type="button"
            variant="ghost"
          >
            <CircleHelp aria-hidden="true" />
          </Button>
        </div>
        <NativeSelect
          aria-describedby={`${id}-avisos`}
          aria-label={T.nivelRotulo(item.titulo)}
          disabled={somenteLeitura}
          onChange={(evento) => onEscolher(item.nome, evento.target.value, item.autonomia)}
          value={nivelNaTela(item)}
        >
          {opcoesDaAcao(item).map((opcao) => (
            <option disabled={!opcao.habilitada} key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="grid gap-1.5" id={`${id}-avisos`}>
        <Recolhivel aberto={acessoAoCrm === ACESSO_AO_CRM.FALTA_LIBERAR}>
          <Aviso
            aoClicar={somenteLeitura ? undefined : () => onLiberarNoCrm(item)}
            carregando={liberando}
            rotulo={T.crmLiberar}
            texto={T.crmFaltaLiberar}
          />
        </Recolhivel>
        <Recolhivel aberto={acessoAoCrm === ACESSO_AO_CRM.INDISPONIVEL}>
          <Aviso texto={T.crmIndisponivel} />
        </Recolhivel>
        <Recolhivel aberto={semTeto || assuntoSemTeto}>
          <Aviso
            aoClicar={somenteLeitura ? undefined : onIrParaTeto}
            rotulo={T.irParaTeto}
            texto={semTeto ? T.semTetoAviso : T.semTetoAssunto}
          />
        </Recolhivel>
      </div>

      <Recolhivel aberto={explicando} id={`${id}-explicacao`}>
        <div className="grid max-w-prose gap-1.5 text-xs text-muted-foreground">
          <p>{item.explicacao}</p>
          {motivoDoTeto && <p>{motivoDoTeto}</p>}
          {item.casosQuePedemAprovacao && <p>{item.casosQuePedemAprovacao}</p>}
          {ehAssunto(item) && item.padrao && <p>{T.assuntoPadrao}</p>}
        </div>
      </Recolhivel>

      {metrica?.sugeridas > 0 && <TaxaDeAprovacao metrica={metrica} />}
    </li>
  );
}
