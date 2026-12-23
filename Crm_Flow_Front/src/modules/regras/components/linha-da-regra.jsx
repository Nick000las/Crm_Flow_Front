/**
 * @file Uma regra na lista do módulo dono do tipo (M8.1): estado, o que está valendo, o rascunho e as
 * ações do ciclo.
 */
import { useState } from 'react';
import { Archive, ChevronDown, History, Pencil, Play } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { estadoDaRegra } from '../lib/regras';
import { DadosDaRegraAtiva } from './dados-da-regra-ativa';

/** O que está valendo e o que espera confirmação. */
function DetalheDaRegra({ regra, descrever }) {
  return (
    <div className="grid gap-2 text-sm">
      {regra.versaoAtiva && (
        <DadosDaRegraAtiva regra={regra}>
          {(dados) => (
            <p>
              <span className="font-medium">Valendo agora: </span>
              {descrever(dados)}
            </p>
          )}
        </DadosDaRegraAtiva>
      )}
      {regra.rascunho && (
        <p>
          <span className="font-medium">Rascunho, ainda sem efeito: </span>
          {descrever(regra.rascunho)}
        </p>
      )}
    </div>
  );
}

/**
 * @param {{ regra: any, somenteLeitura: boolean, descrever: (dados: any) => string,
 *   onEditar: () => void, onAtivar: () => void, onVersoes: () => void, onArquivar: () => void }} props
 */
export function LinhaDaRegra({
  regra,
  somenteLeitura,
  descrever,
  onEditar,
  onAtivar,
  onVersoes,
  onArquivar,
}) {
  const [aberta, setAberta] = useState(false);
  const estado = estadoDaRegra(regra);
  const detalheId = `regra-${regra.id}-detalhe`;

  return (
    <li className="grid gap-2 rounded-xl border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="min-w-0 text-sm font-medium break-words">{regra.nome}</h3>
        <Badge variant={estado.variante}>{estado.rotulo}</Badge>
      </div>
      <div className="flex flex-wrap gap-1">
        <Button
          aria-controls={detalheId}
          aria-expanded={aberta}
          onClick={() => setAberta((atual) => !atual)}
          size="sm"
          type="button"
          variant="ghost"
        >
          <ChevronDown aria-hidden="true" className={aberta ? 'rotate-180' : undefined} />
          Ver regra
          <span className="sr-only"> {regra.nome}</span>
        </Button>
        {!somenteLeitura && (
          <Button onClick={onEditar} size="sm" type="button" variant="ghost">
            <Pencil aria-hidden="true" />
            Editar
            <span className="sr-only"> {regra.nome}</span>
          </Button>
        )}
        {!somenteLeitura && regra.rascunho && (
          <Button onClick={onAtivar} size="sm" type="button" variant="outline">
            <Play aria-hidden="true" />
            Ver prévia e ativar
            <span className="sr-only"> {regra.nome}</span>
          </Button>
        )}
        {regra.versaoAtiva && (
          <Button onClick={onVersoes} size="sm" type="button" variant="ghost">
            <History aria-hidden="true" />
            Versões
            <span className="sr-only"> {regra.nome}</span>
          </Button>
        )}
        {!somenteLeitura && (
          <Button onClick={onArquivar} size="sm" type="button" variant="ghost">
            <Archive aria-hidden="true" />
            Arquivar
            <span className="sr-only"> {regra.nome}</span>
          </Button>
        )}
      </div>
      <div id={detalheId}>{aberta && <DetalheDaRegra descrever={descrever} regra={regra} />}</div>
    </li>
  );
}
