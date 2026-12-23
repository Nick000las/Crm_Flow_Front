/**
 * @file O que a assinatura tem hoje (M9.2) e a próxima cobrança, com a conta aberta.
 */
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import {
  CANCELADA,
  rotuloDoCiclo,
  SUSPENSA,
  temCancelamentoAgendado,
  textoDoAjuste,
  textoDoPeriodo,
  textoDosAddons,
  textoDoValor,
} from '../lib/ciclo';
import { textoDaDuracao, textoDoDesconto } from '../lib/cupons';
import { migracaoDesfeita } from '../lib/migracao';
import { ContaDaCobranca } from './conta-da-cobranca';
import { Dados } from './dados';
import { TextoDoEnvio } from './texto-do-envio';

const SEM_PROXIMA = Object.freeze({
  [CANCELADA]: 'A assinatura foi cancelada e não gera mais cobrança.',
  [SUSPENSA]: 'Com a empresa suspensa, nada novo é cobrado.',
});

function Cartao({ titulo, children }) {
  return (
    <section className="grid content-start gap-4 rounded-xl border border-border bg-card p-4">
      <h2 className="text-base font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

/** @param {{ assinatura: any }} props o detalhe, com `proximaCobranca` */
export function ResumoDaAssinatura({ assinatura }) {
  const {
    situacao,
    plano,
    ciclo,
    addons,
    periodo,
    diaVencimento,
    cupom,
    ajusteCentavos,
    emAbertoCentavos,
    proximaCobranca,
  } = assinatura;
  const vaiRenovar = periodo && situacao !== SUSPENSA && !temCancelamentoAgendado(assinatura);
  const ajuste = textoDoAjuste(ajusteCentavos);

  return (
    <div className="grid gap-4 lg:grid-cols-2" data-tour="assinatura-resumo">
      <Cartao titulo="Plano">
        <Dados
          itens={[
            ['Plano', `${plano.nome} (versão ${plano.numero})`],
            ['Ciclo', rotuloDoCiclo(ciclo)],
            ['Add-ons', textoDosAddons(addons)],
            ['Valor, sem cupom', textoDoValor(assinatura)],
            [
              'Cupom',
              cupom
                ? `${cupom.codigo}: ${textoDoDesconto(cupom)}, ${textoDaDuracao(cupom).toLowerCase()}`
                : 'Nenhum',
            ],
            periodo && ['Período atual', textoDoPeriodo(periodo.inicio, periodo.renovaEm)],
            vaiRenovar && ['Próximo período', `Começa em ${formatarDia(periodo.renovaEm)}`],
            diaVencimento && ['Vencimento', `Todo dia ${diaVencimento}`],
            ajuste && ['Diferença de troca', ajuste],
            emAbertoCentavos > 0 && ['Em aberto', textoDeCentavos(emAbertoCentavos)],
          ]}
        />
      </Cartao>
      <Cartao titulo="Próxima cobrança">
        {proximaCobranca ? (
          <ContaDaCobranca cobranca={proximaCobranca} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {migracaoDesfeita(assinatura)
              ? 'A migração foi desfeita. A empresa continua ativa e nada é cobrado por aqui.'
              : (SEM_PROXIMA[situacao] ?? 'Nenhuma cobrança prevista.')}
          </p>
        )}
        <TextoDoEnvio clienteId={assinatura.cliente.id} />
      </Cartao>
    </div>
  );
}
