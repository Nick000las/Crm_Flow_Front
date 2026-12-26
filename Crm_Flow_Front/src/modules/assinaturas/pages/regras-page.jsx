/**
 * @file Regras das assinaturas (`/assinaturas/regras`, só DONO): "Atraso e suspensão" (M9.4), desligada
 * sem regra ativa; "Nota fiscal" (M9.5), também desligada; "Cobrança pelo Asaas" (M9.3) e "Troca de plano e cancelamento" (M9.2), que sem regra
 * seguem o padrão. No suporte, só lê.
 */
import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { textoDeCentavos } from '@/lib/dinheiro';

import { ExemploDaCobranca } from '../components/exemplo-da-cobranca';
import { ExemploDaRegua } from '../components/exemplo-da-regua';
import { ExemploDoCiclo } from '../components/exemplo-do-ciclo';
import { RegraDaCobrancaDialog } from '../components/regra-da-cobranca-dialog';
import { RegraDaNotaDialog } from '../components/regra-da-nota-dialog';
import { RegraDoCicloDialog } from '../components/regra-do-ciclo-dialog';
import { RegraUnica } from '../components/regra-unica';
import { ReguaDialog } from '../components/regua-dialog';
import { SeloDeTestes } from '../components/selo-de-testes';
import { useOpcoes } from '../hooks/use-assinaturas';
import { situacaoDoAsaas } from '../lib/asaas';
import { PORTAO_REGRAS, ROTAS_ASSINATURAS } from '../lib/assinaturas';
import {
  COBRANCA_PADRAO,
  descreverRegraDaCobranca,
  NOME_DA_COBRANCA,
  TIPO_COBRANCA,
} from '../lib/regra-da-cobranca';
import { descreverRegraDaNota, NOME_DA_NOTA, TIPO_NOTA } from '../lib/regra-da-nota';
import { descreverRegra, NOME_DA_REGRA, REGRA_PADRAO, TIPO_CICLO } from '../lib/regra-do-ciclo';
import { descreverRegua, NOME_DA_REGUA, TIPO_REGUA } from '../lib/regua';

function Quadro({ children }) {
  return (
    <div className="grid justify-items-start gap-1 rounded-xl border border-border bg-surface/60 p-4 text-sm">
      {children}
    </div>
  );
}

function EstadoDaRegua({ ativa }) {
  return (
    <Quadro>
      <Badge variant={ativa ? 'success' : 'warning'}>
        {ativa ? 'Régua ligada' : 'Régua desligada'}
      </Badge>
      <p className="text-muted-foreground">
        {ativa
          ? 'Vale para as cobranças que vencerem a partir da ativação. Arquivar a regra desliga a régua.'
          : 'Ninguém é avisado, marcado como inadimplente nem suspenso por atraso. Ative a regra para ligar.'}
      </p>
    </Quadro>
  );
}

function Padrao({ children }) {
  return (
    <Quadro>
      <h3 className="font-semibold">Valendo agora: o padrão</h3>
      <p className="text-muted-foreground">{children}</p>
    </Quadro>
  );
}

const EstadoDoCiclo = ({ ativa }) =>
  ativa ? null : <Padrao>{descreverRegra(REGRA_PADRAO)}</Padrao>;

function EstadoDaCobranca({ ativa }) {
  const opcoes = useOpcoes();

  return (
    <>
      <SeloDeTestes />
      {opcoes.data && !situacaoDoAsaas(opcoes.data).configurado && (
        <p className="text-sm text-muted-foreground">
          O Asaas não está configurado neste servidor. A regra só tem efeito depois disso.
        </p>
      )}
      {!ativa && <Padrao>{descreverRegraDaCobranca(COBRANCA_PADRAO)}</Padrao>}
    </>
  );
}

function EstadoDaNota({ ativa }) {
  const opcoes = useOpcoes();

  return (
    <>
      <Quadro>
        <Badge variant={ativa ? 'success' : 'warning'}>
          {ativa ? 'Emissão ligada' : 'Emissão desligada'}
        </Badge>
        <p className="text-muted-foreground">
          {ativa
            ? 'Vale para os pagamentos registrados a partir da ativação. Arquivar a regra desliga.'
            : 'Nenhum pagamento gera nota. As faturas funcionam sem isso.'}
        </p>
        <p className="text-muted-foreground">Confira com o contador antes de ativar.</p>
      </Quadro>
      {opcoes.data && !situacaoDoAsaas(opcoes.data).configurado && (
        <p className="text-sm text-muted-foreground">
          O Asaas não está configurado neste servidor. A nota só é emitida depois disso.
        </p>
      )}
    </>
  );
}

const ExemploDaNota = ({ exemplo: { valorCentavos, issCentavos } }) => (
  <p className="text-sm">
    Nota de {textoDeCentavos(valorCentavos)}, com {textoDeCentavos(issCentavos)} de ISS.
  </p>
);

const NOTA = Object.freeze({
  nome: NOME_DA_NOTA,
  tipo: TIPO_NOTA,
  criar: 'Configurar a nota fiscal',
  corrigir: true,
  descrever: descreverRegraDaNota,
  renderExemplo: (exemplo) => <ExemploDaNota exemplo={exemplo} />,
  Formulario: RegraDaNotaDialog,
  Estado: EstadoDaNota,
  textos: {
    ativada: 'Regra ativada. Vale para os pagamentos registrados a partir de agora.',
    arquivar: 'Os pagamentos novos deixam de gerar nota. As notas já pedidas seguem.',
    arquivada: 'Regra arquivada. A emissão de notas está desligada.',
  },
});

const REGUA = Object.freeze({
  nome: NOME_DA_REGUA,
  tipo: TIPO_REGUA,
  criar: 'Configurar a régua',
  descrever: descreverRegua,
  renderExemplo: (exemplo) => <ExemploDaRegua exemplo={exemplo} />,
  Formulario: ReguaDialog,
  Estado: EstadoDaRegua,
  textos: {
    ativada: 'Regra ativada. Vale para as cobranças que vencerem a partir de agora.',
    arquivar:
      'A régua desliga: ninguém mais é avisado, marcado nem suspenso por atraso. Quem já está suspenso continua assim até pagar.',
    arquivada: 'Regra arquivada. A régua está desligada.',
  },
});

const COBRANCA = Object.freeze({
  nome: NOME_DA_COBRANCA,
  tipo: TIPO_COBRANCA,
  criar: 'Configurar o Asaas',
  descrever: descreverRegraDaCobranca,
  renderExemplo: (exemplo) => <ExemploDaCobranca exemplo={exemplo} />,
  Formulario: RegraDaCobrancaDialog,
  Estado: EstadoDaCobranca,
  textos: {
    ativada: 'Regra ativada. Vale para as cobranças enviadas a partir de agora.',
    arquivar: 'Volta a valer o padrão nas próximas cobranças enviadas ao Asaas.',
    arquivada: 'Regra arquivada. Vale o padrão.',
  },
});

const CICLO = Object.freeze({
  nome: NOME_DA_REGRA,
  tipo: TIPO_CICLO,
  criar: 'Mudar o padrão',
  descrever: descreverRegra,
  renderExemplo: (exemplo) => <ExemploDoCiclo exemplo={exemplo} />,
  Formulario: RegraDoCicloDialog,
  Estado: EstadoDoCiclo,
  textos: {
    ativada: 'Regra ativada. Vale para as próximas trocas e cancelamentos.',
    arquivar:
      'Volta a valer o padrão nas próximas trocas e cancelamentos. O que já foi feito não muda.',
    arquivada: 'Regra arquivada. Vale o padrão.',
  },
});

export default function RegrasPage() {
  const { user } = useAuth();
  const [aviso, setAviso] = useState(null);

  if (!podeVer(PORTAO_REGRAS, user)) {
    return <Navigate replace to={ROTAS_ASSINATURAS.ASSINATURAS} />;
  }

  return (
    <>
      <PageHeader
        description="O que acontece quando uma cobrança atrasa, como o Asaas cobra, a nota fiscal de cada pagamento, e quando valem a troca de plano e o cancelamento."
        eyebrow="Assinaturas"
        title="Regras"
      />
      <div className="grid gap-8" data-tour="assinaturas-regras">
        {[REGUA, COBRANCA, NOTA, CICLO].map((config) => (
          <RegraUnica
            config={config}
            key={config.nome}
            onAviso={setAviso}
            somenteLeitura={Boolean(user?.impersonacao)}
          />
        ))}
      </div>
      <StatusToast message={aviso} onDismiss={() => setAviso(null)} />
    </>
  );
}
