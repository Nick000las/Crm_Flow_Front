/**
 * @file O que aconteceu com cada e-mail de um pedido de convite (U1), na ordem do pedido. Quem já tem
 * convite pode receber outro link, e quem está desativado pode voltar, daqui mesmo.
 */
import { useState } from 'react';
import { CheckCircle2, CircleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';

import { reativarPessoa } from '../api/equipe.api';
import { useAcaoDaEquipe } from '../hooks/use-equipe';
import { descreverResultado } from '../lib/equipe';
import { BotaoReenviar } from './botao-reenviar';

function Item({ item, onErro }) {
  const [feito, setFeito] = useState(null);
  const reativar = useAcaoDaEquipe(reativarPessoa);
  const { texto, deuCerto, acao } = descreverResultado(item);
  const certo = deuCerto || feito !== null;
  const Icone = certo ? CheckCircle2 : CircleAlert;

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      <Icone
        aria-hidden="true"
        className={certo ? 'size-4 shrink-0 text-success' : 'size-4 shrink-0 text-warning'}
      />
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-sm font-medium break-all">{item.email}</p>
        <p className="text-xs text-muted-foreground">{feito ?? texto}</p>
        {!feito && acao === 'reativar' && (
          <p className="text-xs text-muted-foreground">
            Reativar interrompe a transferência que estiver em andamento. O que já foi não volta.
          </p>
        )}
      </div>
      {!feito && acao === 'reenviar' && (
        <BotaoReenviar
          id={item.usuarioId}
          onErro={onErro}
          onFeito={() => setFeito('Convite reenviado')}
          quem={item.email}
        />
      )}
      {!feito && acao === 'reativar' && (
        <Button
          loading={reativar.isPending}
          loadingText="Reativando…"
          onClick={() => {
            onErro(null);

            reativar.mutate(item.usuarioId, {
              onSuccess: () => setFeito('Reativado'),
              onError: onErro,
            });
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          Reativar
          <span className="sr-only"> {item.email}</span>
        </Button>
      )}
    </li>
  );
}

/** @param {{ resultados: import('../api/equipe.api').ResultadoDoConvite[] }} props */
export function ResultadoDosConvites({ resultados }) {
  const [erro, setErro] = useState(null);

  return (
    <div className="grid gap-3">
      <ul aria-label="Resultado de cada convite" className="divide-y divide-border">
        {resultados.map((item) => (
          <Item item={item} key={item.email} onErro={setErro} />
        ))}
      </ul>
      <ApiErrorAlert error={erro} />
    </div>
  );
}
