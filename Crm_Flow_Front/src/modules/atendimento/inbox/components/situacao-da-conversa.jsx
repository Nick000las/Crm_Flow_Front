/**
 * @file Situação da conversa no cabeçalho (S2-G05, INB-15), num botão só ("Aberta ▾"): marcar como pendente, adiar (1 hora,
 * amanhã às 9h ou a próxima semana), tirar a marca e resolver. Resolver pede confirmação: a conversa
 * resolvida não volta, e quem escrever depois abre outra.
 */
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { StatusToast } from '@/components/status-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { STATUS_DA_CONVERSA } from '../constants';
import { useAlterarSituacao } from '../hooks/use-situacao-da-conversa';
import { TEXTOS_INBOX as INBOX } from '../lib/inbox-textos';

const SITUACAO = Object.freeze({ NENHUMA: 'nenhuma', PENDENTE: 'pendente', ADIADA: 'adiada' });

const TEXTOS = Object.freeze({
  rotulo: 'Situação',
  pendente: 'Pendente',
  adiadaAte: (quando) => `Adiada até ${quando}`,
  marcarPendente: 'Marcar como pendente',
  adiar1h: 'Adiar 1 hora',
  adiarAmanha: 'Adiar até amanhã, 9h',
  adiarProximaSemana: 'Adiar até a próxima semana, segunda 9h',
  tirarDaMarca: 'Voltar à lista normal',
  resolver: 'Resolver conversa',
  confirmarTitulo: 'Resolver esta conversa?',
  confirmarCorpo:
    'Ela sai das abertas e não volta. Se o cliente escrever depois, abre-se outra conversa.',
  confirmar: 'Resolver',
  cancelar: 'Cancelar',
  erro: 'Não foi possível alterar a situação da conversa.',
});

const formatoDaData = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * @param {{ conversa: { id: string, status: string, situacao?: string, adiadaAte?: string | null } }} props
 */
export function SituacaoDaConversa({ conversa }) {
  const alterar = useAlterarSituacao(conversa.id);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState('');
  const situacao = conversa.situacao ?? SITUACAO.NENHUMA;

  const status = INBOX.statusDaConversa[conversa.status] ?? conversa.status;

  // Encerrada não muda mais: só o selo.
  if (conversa.status === STATUS_DA_CONVERSA.RESOLVIDA) {
    return <Badge variant="outline">{status}</Badge>;
  }

  function mudar(corpo) {
    alterar.mutate(corpo, { onError: () => setAviso(TEXTOS.erro) });
  }

  const rotuloDaMarca =
    situacao === SITUACAO.ADIADA && conversa.adiadaAte
      ? TEXTOS.adiadaAte(formatoDaData.format(new Date(conversa.adiadaAte)))
      : situacao === SITUACAO.PENDENTE
        ? TEXTOS.pendente
        : null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
          disabled={alterar.isPending}
        >
          <span className="sr-only">{TEXTOS.rotulo}: </span>
          {rotuloDaMarca ?? status}
          <ChevronDown aria-hidden="true" data-icon="inline-end" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 ring-border">
          {situacao !== SITUACAO.PENDENTE && (
            <DropdownMenuItem onClick={() => mudar({ acao: 'pendente' })}>
              {TEXTOS.marcarPendente}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => mudar({ acao: 'adiar', atalho: '1h' })}>
            {TEXTOS.adiar1h}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => mudar({ acao: 'adiar', atalho: 'amanha' })}>
            {TEXTOS.adiarAmanha}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => mudar({ acao: 'adiar', atalho: 'proxima_semana' })}>
            {TEXTOS.adiarProximaSemana}
          </DropdownMenuItem>
          {situacao !== SITUACAO.NENHUMA && (
            <DropdownMenuItem onClick={() => mudar({ acao: 'retomar' })}>
              {TEXTOS.tirarDaMarca}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setConfirmando(true)}>
            {TEXTOS.resolver}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog onOpenChange={setConfirmando} open={confirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{TEXTOS.confirmarTitulo}</AlertDialogTitle>
            <AlertDialogDescription>{TEXTOS.confirmarCorpo}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{TEXTOS.cancelar}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmando(false);
                mudar({ acao: 'resolver' });
              }}
            >
              {TEXTOS.confirmar}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
