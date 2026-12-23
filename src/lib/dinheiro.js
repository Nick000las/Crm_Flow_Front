/**
 * @file Formatação e conversão puras de valores monetários em centavos de real (BRL) para cotas e tetos de IA.
 */
/**
 * Dinheiro em centavos de real (B7). Puro.
 *
 * O back manda centavos com até 4 casas (fração de centavo): só a exibição
 * arredonda, para 2 casas em reais. Sem número, "—" — nunca "R$ 0,00".
 */

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const DECIMAL = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

const numero = (valor) => (typeof valor === 'number' && Number.isFinite(valor) ? valor : null);

/** 1234.5678 centavos → "R$ 12,35". @param {unknown} centavos */
export function textoDeCentavos(centavos) {
  const valor = numero(centavos);

  return valor === null ? '—' : BRL.format(valor / 100);
}

/** Texto inicial do campo em reais: 5000 → "50,00"; `null` → "". @param {unknown} centavos */
export function reaisDeCentavos(centavos) {
  const valor = numero(centavos);

  return valor === null ? '' : DECIMAL.format(valor / 100);
}

// "1.234,56" / "1234,5" / "1234.56" / "1.234" (milhar) / "50".
const COM_VIRGULA = /^(\d{1,3}(\.\d{3})+|\d+),\d{1,2}$/;
const PONTO_DECIMAL = /^\d+(\.\d{1,2})?$/;
const SO_MILHAR = /^\d{1,3}(\.\d{3})+$/;

/**
 * Valor digitado em reais → centavos inteiros (o que o back aceita). Maior
 * ou igual a zero, até 2 casas. O arredondamento final evita
 * `0.29 * 100 = 28.999…`.
 *
 * @param {string} texto
 * @returns {{ valor: number } | { erro: true }}
 */
export function centavosDeReais(texto) {
  const limpo = String(texto ?? '')
    .replace(/R\$/g, '')
    .replace(/\s/g, '');

  let normalizado = null;

  if (COM_VIRGULA.test(limpo)) {
    normalizado = limpo.replace(/\./g, '').replace(',', '.');
  } else if (SO_MILHAR.test(limpo)) {
    normalizado = limpo.replace(/\./g, '');
  } else if (PONTO_DECIMAL.test(limpo)) {
    normalizado = limpo;
  }

  const valor = normalizado === null ? NaN : Math.round(Number(normalizado) * 100);

  return Number.isSafeInteger(valor) && valor >= 0 ? { valor } : { erro: true };
}
