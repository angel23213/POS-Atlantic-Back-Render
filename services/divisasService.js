const DIVISA_BASE_DEFAULT = process.env.DIVISA_BASE || 'MXN';
const DIVISA_SIMBOLOS_DEFAULT = process.env.DIVISA_SIMBOLOS || 'USD';
const DIVISA_TIMEOUT_MS = Number(process.env.DIVISA_TIMEOUT_MS || 8000);
const CACHE_TTL_MS = Number(process.env.DIVISA_CACHE_TTL_MS || 60 * 60 * 1000); // 1 hora

const cacheDivisas = new Map();

const normalizarSimbolos = (simbolos) => {
  if (!simbolos) return [];
  const lista = Array.isArray(simbolos) ? simbolos : String(simbolos).split(',');
  return [...new Set(lista.map((s) => s.trim().toUpperCase()).filter(Boolean))];
};

const obtenerTipoCambio = async ({
  base = DIVISA_BASE_DEFAULT,
  simbolos = DIVISA_SIMBOLOS_DEFAULT,
  forzar = false
} = {}) => {
  const monedaBase = String(base || DIVISA_BASE_DEFAULT).trim().toUpperCase();
  const listaSimbolos = normalizarSimbolos(simbolos).filter((m) => m !== monedaBase);

  if (!/^[A-Z]{3}$/.test(monedaBase)) {
    const err = new Error('La moneda base debe tener un código ISO de 3 letras (ej. MXN, USD).');
    err.status = 400;
    throw err;
  }

  const claveCache = `${monedaBase}:${listaSimbolos.join(',') || 'TODAS'}`;
  const ahora = Date.now();
  const entradaCache = cacheDivisas.get(claveCache);

  if (!forzar && entradaCache && ahora < entradaCache.expiraEn) {
    return { ...entradaCache.datos, desde_cache: true };
  }

  const params = new URLSearchParams({ from: monedaBase });
  if (listaSimbolos.length > 0) {
    params.set('to', listaSimbolos.join(','));
  }

  const url = `https://api.frankfurter.app/latest?${params.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DIVISA_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });

    if (!response.ok) {
      const err = new Error(`Frankfurter respondió con estado ${response.status}`);
      err.status = 502;
      throw err;
    }

    const raw = await response.json();
    const payload = {
      proveedor: 'frankfurter',
      base: raw.base || monedaBase,
      fecha: raw.date || new Date().toISOString().slice(0, 10),
      tasas: raw.rates || {}
    };

    cacheDivisas.set(claveCache, {
      expiraEn: ahora + CACHE_TTL_MS,
      datos: payload
    });

    return { ...payload, desde_cache: false };
  } catch (error) {
    if (entradaCache && entradaCache.datos) {
      return {
        ...entradaCache.datos,
        desde_cache: true,
        aviso: 'Respuesta servida desde caché por fallo o demora en Frankfurter.'
      };
    }

    if (error.name === 'AbortError') {
      const err = new Error('Tiempo de espera agotado al consultar Frankfurter.');
      err.status = 504;
      throw err;
    }

    const err = new Error(error.message || 'Error al consultar el servicio de divisas.');
    err.status = error.status || 502;
    throw err;
  } finally {
    clearTimeout(timer);
  }
};

module.exports = {
  obtenerTipoCambio
};