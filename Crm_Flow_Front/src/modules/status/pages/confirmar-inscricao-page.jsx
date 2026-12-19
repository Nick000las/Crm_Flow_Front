/**
 * @file Confirmação da inscrição (`/status/confirmar?token=`, M6): só quem confirma recebe os
 * avisos. O link vale 7 dias; vencido, inválido ou cancelado, a pessoa se inscreve de novo.
 */
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Alert } from '@/components/ui/alert';

import { confirmarInscricao } from '../api/status.api';
import { AcaoDoLink } from '../components/acao-do-link';

export default function ConfirmarInscricaoPage() {
  return (
    <AcaoDoLink
      carregando="Confirmando a inscrição…"
      enviar={confirmarInscricao}
      tituloDoErro="Não foi possível confirmar a inscrição"
    >
      {(dados) =>
        dados?.confirmado ? (
          <Alert icon={CheckCircle2} variant="success">
            <p className="text-sm">
              Inscrição confirmada. Você vai receber os avisos de incidentes e manutenções.{' '}
              <Link className="font-medium underline underline-offset-4" to="/status">
                Ver o status
              </Link>
            </p>
          </Alert>
        ) : (
          <Alert icon={CircleAlert} variant="warning">
            <p className="text-sm">
              Este link não vale mais. Inscreva-se de novo na{' '}
              <Link className="font-medium underline underline-offset-4" to="/status">
                página de status
              </Link>
              .
            </p>
          </Alert>
        )
      }
    </AcaoDoLink>
  );
}
