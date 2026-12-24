/**
 * @file Versões publicadas, da mais nova para a mais antiga. Cada uma é imutável: a prévia
 * mostra o formulário como o link vai mostrar.
 */
import { useState } from 'react';
import { Eye } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

import { ROTULO_USUARIO_REMOVIDO } from '../../constants';
import { formatarInstante } from '../../lib/formatadores';
import { BotaoIcone } from '../botao-icone';
import { PreviaVersaoDialog } from './previa-versao-dialog';

/**
 * Versões publicadas, da mais nova para a mais antiga. Cada uma é imutável:
 * a prévia mostra o formulário como o link vai mostrar.
 *
 * @param {{
 *   formulario: import('../../lib/formularios').DetalheDoFormulario,
 *   nomePorId: Map<string, string>,
 * }} props
 */
export function VersoesDoFormulario({ formulario, nomePorId }) {
  const [aberta, setAberta] = useState(null);

  return (
    <Card
      aria-labelledby="formulario-versoes-titulo"
      as="section"
      className="grid gap-3 p-4"
      layout="plain"
    >
      <h2 className="text-sm font-semibold" id="formulario-versoes-titulo">
        Versões publicadas
      </h2>
      {formulario.versoes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma ainda. Publicar grava uma versão nova; as anteriores não mudam.
        </p>
      ) : (
        <ul className="-my-1.5 grid divide-y divide-border">
          {formulario.versoes.map((versao) => (
            <li className="flex items-center gap-2 py-1.5 text-sm" key={versao.id}>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium tabular-nums">
                  v{versao.versao}
                  {versao.id === formulario.versaoAtual?.id && (
                    <Badge variant="secondary">atual</Badge>
                  )}
                </p>
                <p className="text-xs wrap-anywhere text-muted-foreground tabular-nums">
                  {formatarInstante(versao.publicadaEm)}
                  {versao.publicadaPor &&
                    ` · por ${nomePorId.get(versao.publicadaPor) ?? ROTULO_USUARIO_REMOVIDO}`}
                </p>
              </div>
              <BotaoIcone
                icone={Eye}
                onClick={() => setAberta(versao)}
                rotulo={`Pré-visualizar a versão ${versao.versao}`}
              />
            </li>
          ))}
        </ul>
      )}

      <PreviaVersaoDialog
        formularioId={formulario.id}
        onFechar={() => setAberta(null)}
        versao={aberta}
      />
    </Card>
  );
}
