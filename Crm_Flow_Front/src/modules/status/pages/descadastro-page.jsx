/**
 * @file Descadastro dos avisos da página de status (`/status/descadastro?token=`, M6). O back
 * responde 200 sempre, então a tela é sempre a de sucesso.
 */
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Alert } from '@/components/ui/alert';

import { cancelarInscricao } from '../api/status.api';
import { AcaoDoLink } from '../components/acao-do-link';

export default function DescadastroPage() {
  return (
    <AcaoDoLink
      carregando="Cancelando os avisos…"
      enviar={cancelarInscricao}
      tituloDoErro="Não foi possível cancelar os avisos"
    >
      {() => (
        <Alert icon={CheckCircle2} variant="success">
          <p className="text-sm">
            Pronto, você não vai mais receber estes avisos.{' '}
            <Link className="font-medium underline underline-offset-4" to="/status">
              Ver o status
            </Link>
          </p>
        </Alert>
      )}
    </AcaoDoLink>
  );
}
