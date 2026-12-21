/**
 * @file Cliente HTTP compartilhado: envelopes de resposta, erros e transporte das requisições.
 */
import {
  ApiError,
  CLIENT_ERROR_CODES,
  createApiErrorFromResponse,
  createNetworkError,
} from './api-error.js';
import { parseFilename } from './content-disposition.js';

export {
  ACCESS_ERROR_CODES,
  ApiError,
  CLIENT_ERROR_CODES,
  getFieldError,
  isAbortError,
  isAccessError,
  toApiError,
} from './api-error.js';

const DEFAULT_API_URL = 'http://localhost:3000';

export const API_BASE_URL = (import.meta.env?.VITE_API_URL?.trim() || DEFAULT_API_URL).replace(
  /\/+$/,
  '',
);

const STATUS_MUITAS_TENTATIVAS = 429;

function buildApiUrl(path) {
  return `${API_BASE_URL}/${path.replace(/^\/+/, '')}`;
}

async function readResponse(response) {
  if (response.status === 204) {
    return null;
  }

  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Cliente HTTP compartilhado para chamadas ao backend.
 *
 * Corpo: `json` é serializado e ganha `Content-Type`; `body: FormData` segue
 * sem `Content-Type`, para o navegador montar o boundary do multipart.
 * Resposta: com `responseType: 'blob'` o retorno é `{ blob, filename }` em vez
 * do JSON desembrulhado; erros continuam chegando como `ApiError`.
 *
 * @param {string} path
 * @param {RequestInit & {
 *   accessToken?: string,
 *   json?: unknown,
 *   responseType?: 'json' | 'blob',
 * }} [options]
 */
export async function apiRequest(path, options = {}) {
  const {
    accessToken,
    json,
    responseType = 'json',
    headers: customHeaders,
    ...requestOptions
  } = options;
  const headers = new Headers(customHeaders);

  headers.set('Accept', responseType === 'blob' ? '*/*' : 'application/json');

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  if (json !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  let response;
  let data;
  let body = requestOptions.body;

  if (json !== undefined) {
    try {
      body = JSON.stringify(json);
    } catch (cause) {
      throw new ApiError('Não foi possível preparar os dados da solicitação.', {
        code: CLIENT_ERROR_CODES.INVALID_REQUEST,
        cause,
      });
    }
  }

  try {
    response = await fetch(buildApiUrl(path), {
      ...requestOptions,
      credentials: requestOptions.credentials ?? 'include',
      headers,
      body,
    });

    if (response.ok && responseType === 'blob') {
      return {
        blob: await response.blob(),
        filename: parseFilename(response.headers.get('Content-Disposition')),
      };
    }

    data = await readResponse(response);
  } catch (error) {
    throw createNetworkError(error);
  }

  if (!response.ok) {
    const erro = createApiErrorFromResponse(data, response.status);
    // 429: quantos segundos esperar (segundos inteiros, 1 a 900, exposto pelo
    // CORS). Lido pelo login (`lib/limite-tentativas.js`, padrão de 60 s se
    // faltar) e pela página pública do formulário.
    const retryAfter = Number(response.headers.get('Retry-After'));

    if (response.status === STATUS_MUITAS_TENTATIVAS && retryAfter > 0) {
      erro.retryAfter = retryAfter;
    }

    throw erro;
  }

  return unwrapResponseData(data);
}

/**
 * Cliente HTTP compartilhado. Os métodos retornam diretamente o corpo da
 * resposta já convertido de JSON.
 */
export const api = {
  request: apiRequest,

  get(path, options = {}) {
    return apiRequest(path, { ...options, method: 'GET' });
  },

  post(path, json, options = {}) {
    return apiRequest(path, { ...options, method: 'POST', json });
  },

  put(path, json, options = {}) {
    return apiRequest(path, { ...options, method: 'PUT', json });
  },

  patch(path, json, options = {}) {
    return apiRequest(path, { ...options, method: 'PATCH', json });
  },

  delete(path, options = {}) {
    return apiRequest(path, { ...options, method: 'DELETE' });
  },

  /** Envia multipart; o navegador define o `Content-Type` com o boundary. */
  upload(path, formData, options = {}) {
    // `method` em `options` troca o POST (ex.: PUT do comprovante no financeiro).
    return apiRequest(path, { ...options, method: options.method ?? 'POST', body: formData });
  },

  /** POST com resposta binária. Retorna `{ blob, filename }`. */
  download(path, json, options = {}) {
    return apiRequest(path, {
      ...options,
      method: 'POST',
      json,
      responseType: 'blob',
    });
  },
};

function isBackendHealth(data) {
  return (
    data !== null &&
    typeof data === 'object' &&
    data.status === 'ok' &&
    typeof data.service === 'string' &&
    Array.isArray(data.modules) &&
    data.modules.every((module) => typeof module === 'string') &&
    Number.isInteger(data.uptimeSeconds) &&
    data.uptimeSeconds >= 0
  );
}

export async function getBackendHealth(options = {}) {
  const data = await api.get('/health', options);

  if (!isBackendHealth(data)) {
    throw new ApiError('A API respondeu, mas o health check retornou dados inválidos.', {
      status: 200,
      code: CLIENT_ERROR_CODES.INVALID_RESPONSE,
      data,
    });
  }

  return data;
}

export default api;

/** @param {unknown} payload */
function unwrapResponseData(payload) {
  if (
    payload !== null &&
    typeof payload === 'object' &&
    !Array.isArray(payload) &&
    Object.prototype.hasOwnProperty.call(payload, 'data') &&
    typeof payload.statusCode === 'number' &&
    !Object.prototype.hasOwnProperty.call(payload, 'error')
  ) {
    return payload.data;
  }

  return payload;
}
