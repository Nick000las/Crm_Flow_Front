/**
 * @file Cartão "Pix Automático" em Minha conta (M9.3b, só o DONO): gera o QR Code que paga a mensalidade
 * e autoriza as próximas, e acompanha até o banco confirmar.
 */
import { useId, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { toApiError } from '@/services/api-error';

import {
  AGUARDANDO_PAGAMENTO,
  descreverPixAutomatico,
  DISPONIVEL,
  intervaloDaConsulta,
  podeAtivarPixAutomatico,
} from '../lib/pix-automatico';

const ROTA = '/conta/pix-automatico';
const CHAVE = ['conta', 'pix-automatico'];
const TAMANHO_QR = 208;

function Ativar() {
  const { authApi, user } = useAuth();
  const queryClient = useQueryClient();
  const ativar = useMutation({
    // Uma leitura que começou antes traria de volta a situação anterior.
    onMutate: () => queryClient.cancelQueries({ queryKey: CHAVE }),
    mutationFn: () => authApi.post(ROTA),
    onSuccess: (pix) => queryClient.setQueryData(CHAVE, pix),
    // No 409, a situação mudou desde a última leitura.
    onError: (erro) =>
      toApiError(erro).status === 409 && queryClient.invalidateQueries({ queryKey: CHAVE }),
  });

  if (!podeAtivarPixAutomatico(user)) {
    return (
      <p className="text-sm text-muted-foreground">Só o proprietário da empresa pode ativar.</p>
    );
  }

  return (
    <>
      <ApiErrorAlert error={ativar.error} title="Não foi possível gerar o QR Code" />
      <div>
        <Button
          loading={ativar.isPending}
          loadingText="Gerando o QR Code…"
          onClick={() => ativar.mutate()}
          type="button"
        >
          <QrCode aria-hidden="true" />
          Ativar Pix Automático
        </Button>
      </div>
    </>
  );
}

/** Sempre desenhado do código: a imagem da API pode vir `null`. @param {{ codigo: string }} props */
function CodigoPix({ codigo }) {
  const id = useId();
  const campo = useRef(null);
  const [aviso, setAviso] = useState('');

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setAviso('Código copiado.');
    } catch {
      campo.current?.select();
      setAviso('Não deu para copiar sozinho. O código está selecionado: copie por ele.');
    }
  }

  return (
    <div className="grid gap-3">
      <div className="justify-self-start rounded-lg border border-border bg-white p-3">
        <QRCodeSVG
          aria-label="QR Code do Pix Automático"
          role="img"
          size={TAMANHO_QR}
          title="QR Code do Pix Automático"
          value={codigo}
        />
      </div>
      <div className="grid max-w-md gap-1.5">
        <label className="text-sm" htmlFor={id}>
          No celular, copie o código e cole no aplicativo do banco:
        </label>
        <div className="flex flex-wrap gap-2">
          <Input
            className="text-xs"
            id={id}
            onFocus={(event) => event.target.select()}
            readOnly
            ref={campo}
            value={codigo}
            wrapperClassName="min-w-0 flex-1"
          />
          <Button onClick={copiar} type="button" variant="outline">
            <Copy aria-hidden="true" />
            Copiar código
          </Button>
        </div>
        <p className="text-xs" role="status">
          {aviso}
        </p>
      </div>
      <p className="text-sm text-muted-foreground">
        Depois de pagar, espere alguns segundos: esta tela muda sozinha.
      </p>
    </div>
  );
}

export function PixAutomaticoSection() {
  const { authApi } = useAuth();
  const consulta = useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => authApi.get(ROTA, { signal }),
    refetchInterval: ({ state }) => intervaloDaConsulta(state.data),
    // Quem volta do aplicativo do banco vê a situação de agora.
    staleTime: 0,
  });
  const pix = consulta.data;
  const descricao = descreverPixAutomatico(pix);
  // 404: esta plataforma não cobra pelo sistema.
  const falhou = !pix && consulta.error && toApiError(consulta.error).status !== 404;

  // Enquanto carrega também: a maioria das empresas não tem a oferta.
  if (!descricao && !falhou) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode aria-hidden="true" className="size-4" />
          Pix Automático
        </CardTitle>
        <CardDescription>
          Você autoriza uma vez, no seu banco, e a mensalidade é debitada sozinha no vencimento.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {falhou ? (
          <ApiErrorAlert
            error={consulta.error}
            title="Não foi possível carregar o Pix Automático"
          />
        ) : (
          <>
            <div className="grid gap-1 text-sm" role="status">
              {descricao.anterior && <p className="text-muted-foreground">{descricao.anterior}</p>}
              <p className="font-medium">{descricao.titulo}</p>
              {descricao.texto && <p>{descricao.texto}</p>}
            </div>
            {pix.situacao === DISPONIVEL && <Ativar />}
            {pix.situacao === AGUARDANDO_PAGAMENTO && (
              <CodigoPix codigo={pix.qrCode.copiaECola} key={pix.qrCode.copiaECola} />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
