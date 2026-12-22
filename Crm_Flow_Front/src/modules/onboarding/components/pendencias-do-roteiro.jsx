/**
 * @file Pendências do checklist (M3) dentro do roteiro do assistente: o que ainda falta e só se faz na
 * tela de cada item.
 */
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { itemDoGuia } from '@/lib/onboarding';

import { AcaoDoItem } from './acao-do-item';

/** @param {{ pendencias: { chave: string, obrigatorio: boolean }[] }} props */
export function PendenciasDoRoteiro({ pendencias }) {
  if (pendencias.length === 0) {
    return null;
  }

  return (
    <Card data-tour="roteiro-pendencias">
      <CardHeader>
        <CardTitle>Falta configurar nas telas</CardTitle>
        <CardDescription>
          Estes itens não são feitos pelo assistente. Cada um sai da lista quando você o conclui.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul aria-label="Pendências" className="divide-y divide-border/60">
          {pendencias.map(({ chave, obrigatorio }) => {
            const info = itemDoGuia(chave);

            return (
              <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={chave}>
                <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {info.rotulo}
                    {obrigatorio && <Badge variant="warning">Obrigatório</Badge>}
                  </p>
                  {info.descricao && (
                    <p className="text-xs text-muted-foreground">{info.descricao}</p>
                  )}
                </div>
                <AcaoDoItem chave={chave} />
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
