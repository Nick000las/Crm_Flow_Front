/**
 * @file O cartão "Cobrança" da ficha do cliente (M9.3 e M9.3b): origem, cartão automático, cartão
 * guardado e Pix Automático.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';

import { useOpcoes } from '../hooks/use-assinaturas';
import { DADOS_PARA_O_ASAAS, dadosDaCobranca, situacaoDoAsaas } from '../lib/asaas';
import { idDoCampo } from '../lib/clientes';
import { focarCampo } from '../lib/foco';
import { CobrancaDialog } from './cobranca-dialog';
import { Dados } from './dados';
import { SeloDeTestes } from './selo-de-testes';

/** @param {{ cliente: any, onAviso: (aviso: string) => void }} props */
export function CobrancaDoCliente({ cliente, onAviso }) {
  const [aberto, setAberto] = useState(false);
  const opcoes = useOpcoes();
  const { configurado } = situacaoDoAsaas(opcoes.data);
  // Sem a empresa, não há o que ligar.
  const podeMudar = configurado && opcoes.permissoes.editarAssinatura && Boolean(cliente.empresa);

  return (
    <section
      aria-labelledby="cobranca-do-cliente"
      className="grid gap-3 rounded-xl border border-border bg-card p-4"
      data-tour="assinaturas-cobranca"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold" id="cobranca-do-cliente">
            Cobrança
          </h2>
          <SeloDeTestes />
        </div>
        {podeMudar && (
          <Button onClick={() => setAberto(true)} size="sm" type="button" variant="outline">
            Mudar cobrança
          </Button>
        )}
      </div>
      <Dados itens={dadosDaCobranca(cliente)} />
      {aberto && (
        <CobrancaDialog
          cliente={cliente}
          onClose={() => setAberto(false)}
          onFeito={() => {
            setAberto(false);
            onAviso('Cobrança do cliente atualizada.');
          }}
          onPreencherDados={() => {
            setAberto(false);

            focarCampo(
              idDoCampo(
                DADOS_PARA_O_ASAAS.find((campo) => cliente.faltando.includes(campo)) ??
                  DADOS_PARA_O_ASAAS[0],
              ),
            );
          }}
        />
      )}
    </section>
  );
}
