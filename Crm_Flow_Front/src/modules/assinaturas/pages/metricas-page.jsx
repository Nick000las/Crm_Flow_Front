/**
 * @file Métricas das assinaturas no módulo (`/assinaturas/metricas`, M9.7), para DONO e OPERADOR.
 */
import { PainelDeMetricas } from '../components/metricas/painel-de-metricas';
import { useMetricas } from '../hooks/use-assinaturas';

export default function MetricasPage() {
  return <PainelDeMetricas consulta={useMetricas()} eyebrow="Assinaturas" />;
}
