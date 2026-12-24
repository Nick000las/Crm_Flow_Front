/**
 * @file SQL da demonstração, só para o que a API não permite (datas no passado, estados que nascem
 * de um worker). Fala com o contêiner local por `docker exec`: não aceita endereço de banco, então
 * nunca alcança outro.
 */
import { spawnSync } from 'node:child_process';
import process from 'node:process';

const CONTEINER = 'matiz-demo-pg';
const BANCO = process.env.DEMO_BANCO ?? 'matiz_demo';
const LIMITE_DA_SAIDA = 64 * 1024 * 1024;

/** Texto, número, data, booleano, nulo ou objeto (JSON) como literal do Postgres. */
export function literal(valor) {
  if (valor === null || valor === undefined) {
    return 'NULL';
  }

  if (typeof valor === 'number' || typeof valor === 'boolean') {
    return String(valor);
  }

  if (valor instanceof Date) {
    return `'${valor.toISOString().replace('T', ' ').replace('Z', '')}'`;
  }

  const texto = typeof valor === 'object' ? JSON.stringify(valor) : String(valor);

  return `'${texto.replaceAll("'", "''")}'`;
}

/** Monta o SQL com os valores já escapados: `` sql`... ${valor}` ``. */
export const sql = (partes, ...valores) =>
  partes.reduce((texto, parte, indice) => texto + literal(valores[indice - 1]) + parte);

/**
 * Executa os comandos numa transação só. Os gatilhos ficam desligados: histórico e eventos são
 * imutáveis no produto, e aqui precisam ganhar a data do passado.
 *
 * @param {string[]} comandos
 */
export function executar(comandos) {
  const { status, stderr } = spawnSync(
    'docker',
    [
      ...['exec', '-i', CONTEINER, 'psql', '-U', 'neondb_owner', '-d', BANCO],
      ...['-q', '-v', 'ON_ERROR_STOP=1', '-1', '-f', '-'],
    ],
    {
      input: ['SET session_replication_role = replica;', ...comandos.map((c) => `${c};`)].join(
        '\n',
      ),
      encoding: 'utf8',
      maxBuffer: LIMITE_DA_SAIDA,
    },
  );

  if (status !== 0) {
    throw new Error(`SQL da demonstração falhou: ${stderr}`);
  }
}

/** Linhas de um SELECT, como objetos. */
export function consultar(comando) {
  const { status, stdout, stderr } = spawnSync(
    'docker',
    [
      ...['exec', '-i', CONTEINER, 'psql', '-U', 'neondb_owner', '-d', BANCO, '-At', '-c'],
      `SELECT coalesce(json_agg(t), '[]') FROM (${comando}) t`,
    ],
    { encoding: 'utf8', maxBuffer: LIMITE_DA_SAIDA },
  );

  if (status !== 0) {
    throw new Error(`Consulta da demonstração falhou: ${stderr}`);
  }

  return JSON.parse(stdout);
}
