/**
 * @file Página de status (M4): estados dos componentes e dos incidentes, cores, formatação da
 * disponibilidade e validação do formulário de incidente/manutenção do MASTER. Puro.
 */

/** Do melhor ao pior, como o back (`geral` é o pior dos componentes). */
export const ESTADOS_COMPONENTE = Object.freeze({
  operacional: { rotulo: 'Operacional', cor: 'bg-success', texto: 'text-success' },
  manutencao: { rotulo: 'Em manutenção', cor: 'bg-info', texto: 'text-info' },
  degradado: { rotulo: 'Desempenho degradado', cor: 'bg-warning', texto: 'text-warning' },
  // Sem token laranja no tema: a interrupção parcial usa o tom destrutivo mais leve.
  parcial: { rotulo: 'Interrupção parcial', cor: 'bg-destructive/60', texto: 'text-destructive' },
  fora: { rotulo: 'Fora do ar', cor: 'bg-destructive', texto: 'text-destructive' },
});

export const ROTULO_GERAL = Object.freeze({
  operacional: 'Todos os sistemas operacionais',
  manutencao: 'Manutenção em andamento',
  degradado: 'Alguns sistemas com desempenho degradado',
  parcial: 'Interrupção parcial em alguns sistemas',
  fora: 'Interrupção grave em andamento',
});

/** Chaves estáveis do back; o `nome` de exibição vem pronto da API pública. */
export const COMPONENTES = Object.freeze({
  api: 'API',
  banco: 'Banco de dados',
  fila: 'Fila de processamento',
  whatsapp: 'WhatsApp',
  ia: 'Inteligência artificial',
});

export const ESTADOS_INCIDENTE = Object.freeze({
  investigando: 'Investigando',
  identificado: 'Identificado',
  monitorando: 'Monitorando',
  resolvido: 'Resolvido',
});

export const ESTADOS_MANUTENCAO = Object.freeze({
  agendada: 'Agendada',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
});

export const TIPOS_INCIDENTE = Object.freeze({
  incidente: 'Incidente',
  manutencao: 'Manutenção',
});

/** `manutencao` é exclusivo da manutenção. */
export const IMPACTOS = Object.freeze({
  degradado: 'Degradado',
  parcial: 'Parcial',
  fora: 'Fora do ar',
  manutencao: 'Manutenção',
});

/** @param {string} estado */
export function estadoDoComponente(estado) {
  return (
    ESTADOS_COMPONENTE[estado] ?? { rotulo: String(estado ?? '—'), cor: 'bg-muted', texto: '' }
  );
}

/** @param {'incidente' | 'manutencao'} tipo */
export function estadosValidosDoTipo(tipo) {
  return Object.keys(tipo === 'manutencao' ? ESTADOS_MANUTENCAO : ESTADOS_INCIDENTE);
}

/** @param {'incidente' | 'manutencao'} tipo */
export function impactosDoTipo(tipo) {
  return tipo === 'manutencao' ? ['manutencao'] : ['degradado', 'parcial', 'fora'];
}

/** Rótulo do estado de um incidente ou manutenção. @param {string} estado */
export function rotuloDoEstadoDoIncidente(estado) {
  return ESTADOS_INCIDENTE[estado] ?? ESTADOS_MANUTENCAO[estado] ?? String(estado ?? '—');
}

/** Incidente resolvido ou manutenção concluída. @param {{ estado?: string }} incidente */
export function incidenteEncerrado(incidente) {
  return incidente?.estado === 'resolvido' || incidente?.estado === 'concluida';
}

const PERCENTUAL = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** `99.03` → "99,03%"; `null` → "sem dados". @param {number | null | undefined} valor */
export function formatarDisponibilidade(valor) {
  return Number.isFinite(valor) ? `${PERCENTUAL.format(valor)}%` : 'sem dados';
}

const FUSO_BRASILIA = '-03:00';
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

/** `('2027-01-10', '14:30')` → ISO de Brasília, ou `null` se incompleto. */
export function instanteDeBrasilia(data, hora) {
  if (!DATA_ISO.test(data ?? '') || !HORA.test(hora ?? '')) {
    return null;
  }

  const iso = `${data}T${hora}:00${FUSO_BRASILIA}`;

  return Number.isNaN(new Date(iso).getTime()) ? null : iso;
}

export function valoresIniciaisDoIncidente() {
  return {
    tipo: 'incidente',
    titulo: '',
    impacto: 'degradado',
    componentes: [],
    mensagem: '',
    inicioData: '',
    inicioHora: '',
    fimData: '',
    fimHora: '',
  };
}

/**
 * Formulário → corpo de `POST /admin/status/incidentes`. Erros com as chaves do back.
 *
 * @param {ReturnType<typeof valoresIniciaisDoIncidente>} valores
 */
export function validarIncidente(valores) {
  const erros = {};
  const tipo = valores.tipo === 'manutencao' ? 'manutencao' : 'incidente';
  const titulo = String(valores.titulo ?? '').trim();
  const mensagem = String(valores.mensagem ?? '').trim();
  const componentes = (valores.componentes ?? []).filter((chave) =>
    Object.hasOwn(COMPONENTES, chave),
  );
  const inicioPrevisto = instanteDeBrasilia(valores.inicioData, valores.inicioHora);
  const fimPrevisto = instanteDeBrasilia(valores.fimData, valores.fimHora);

  if (!titulo) {
    erros.titulo = 'Informe o título.';
  }

  if (!mensagem) {
    erros.mensagem = 'Escreva a primeira atualização.';
  }

  if (componentes.length === 0) {
    erros.componentes = 'Marque ao menos um componente afetado.';
  }

  if (!impactosDoTipo(tipo).includes(valores.impacto)) {
    erros.impacto = 'Escolha o impacto.';
  }

  if (tipo === 'manutencao') {
    if (!inicioPrevisto) {
      erros.inicioPrevisto = 'Informe o início previsto.';
    }

    if (!fimPrevisto) {
      erros.fimPrevisto = 'Informe o fim previsto.';
    } else if (inicioPrevisto && new Date(fimPrevisto) <= new Date(inicioPrevisto)) {
      erros.fimPrevisto = 'O fim precisa ser depois do início.';
    }
  }

  if (Object.keys(erros).length > 0) {
    return { erros };
  }

  const corpo = { tipo, titulo, impacto: valores.impacto, componentes, mensagem };

  if (inicioPrevisto) {
    corpo.inicioPrevisto = inicioPrevisto;
  }

  if (fimPrevisto) {
    corpo.fimPrevisto = fimPrevisto;
  }

  return { corpo };
}

const DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

const DIA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** ISO → "10/01/2027, 14:30" em São Paulo. */
export function formatarMomento(iso) {
  const data = iso ? new Date(iso) : null;

  return data && !Number.isNaN(data.getTime()) ? DATA_HORA.format(data) : '—';
}

/** `AAAA-MM-DD` (já no dia de São Paulo) → "10 de jan. de 2027". */
export function formatarDia(dia) {
  const data = typeof dia === 'string' ? new Date(`${dia}T12:00:00Z`) : null;

  return data && !Number.isNaN(data.getTime()) ? DIA.format(data) : String(dia ?? '—');
}
