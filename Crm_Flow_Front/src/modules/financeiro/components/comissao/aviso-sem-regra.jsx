/**
 * @file Aviso de quem estava marcado na conta e ficou sem comissão, por não ter regra (M7.4). Fica na
 * tela até o DONO fechar: o back só diz isso na resposta da baixa.
 */
import { TriangleAlert } from 'lucide-react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import { avisoSemRegra } from '../../lib/comissao';

/** @param {{ semRegra: { id: string, nome: string }[] | null | undefined, onFechar: () => void, className?: string }} props */
export function AvisoSemRegra({ semRegra, onFechar, className }) {
  const texto = avisoSemRegra(semRegra);

  if (!texto) {
    return null;
  }

  return (
    <Alert className={className} icon={TriangleAlert} role="alert" variant="warning">
      <p className="font-medium">{texto}</p>
      <p className="mt-1">
        Criar a regra depois não gera a comissão desta baixa. Para gerar, crie a regra em Comissões,
        estorne a baixa e registre de novo.
      </p>
      <Button className="mt-2" onClick={onFechar} size="sm" type="button" variant="outline">
        Entendi
      </Button>
    </Alert>
  );
}
