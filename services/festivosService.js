const FESTIVO_PAIS_DEFAULT = (process.env.FESTIVO_PAIS || 'MX').toUpperCase();
const FESTIVO_TIMEOUT_MS = Number(process.env.FESTIVO_TIMEOUT_MS || 8000);
const CACHE_TTL_MS = Number(process.env.FESTIVO_CACHE_TTL_MS || 24 * 60 * 60 * 1000); // 24 horas

const cacheFestivos = new Map();

const obtenerFechaLocal = (fecha = new Date()) => {
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const obtenerFestivosAnio = async ({ anio, pais = FESTIVO_PAIS_DEFAULT, forzar = false } = {}) => {
  const codigoPais = String(pais || FESTIVO_PAIS_DEFAULT).trim().toUpperCase();
  const anioNum = Number(anio || new Date().getFullYear());

  if (!/^[A-Z]{2}$/.test(codigoPais)) {
    const err = new Error('El código de país debe tener 2 letras ISO (ej. MX, US).');
    err.status = 400;
    throw err;
  }

  if (!Number.isInteger(anioNum) || anioNum < 1900 || anioNum > 2100) {
    const err = new Error('Año no válido para consultar días festivos.');
    err.status = 400;
    throw err;
  }

  const claveCache = `${anioNum}:${codigoPais}`;
  const ahora = Date.now();
  const entrada = cacheFestivos.get(claveCache);

  if (!forzar && entrada && ahora < entrada.expiraEn) {
    return { ...entrada.datos, desde_cache: true };
  }

  const url = `https://date.nager.at/api/v3/PublicHolidays/${anioNum}/${codigoPais}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FESTIVO_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });

    if (response.status === 204) {
      const vacio = { proveedor: 'nager-date', anio: anioNum, pais: codigoPais, festivos: [] };
      cacheFestivos.set(claveCache, { expiraEn: ahora + CACHE_TTL_MS, datos: vacio });
      return { ...vacio, desde_cache: false };
    }

    if (!response.ok) {
      const err = new Error(`Nager.Date respondió con estado ${response.status}`);
      err.status = 502;
      throw err;
    }

    const raw = await response.json();
    const festivos = Array.isArray(raw)
      ? raw.map((item) => ({
          fecha: item.date,
          nombre: item.localName || item.name || 'Día festivo',
          nombre_ingles: item.name || null,
          global: Boolean(item.global),
          tipos: Array.isArray(item.types) ? item.types : []
        }))
      : [];

    const payload = {
      proveedor: 'nager-date',
      anio: anioNum,
      pais: codigoPais,
      festivos
    };

    cacheFestivos.set(claveCache, { expiraEn: ahora + CACHE_TTL_MS, datos: payload });
    return { ...payload, desde_cache: false };
  } catch (error) {
    if (entrada && entrada.datos) {
      return {
        ...entrada.datos,
        desde_cache: true,
        aviso: 'Respuesta servida desde caché por fallo o demora en Nager.Date.'
      };
    }

    if (error.name === 'AbortError') {
      const err = new Error('Tiempo de espera agotado al consultar Nager.Date.');
      err.status = 504;
      throw err;
    }

    const err = new Error(error.message || 'Error al consultar días festivos.');
    err.status = error.status || 502;
    throw err;
  } finally {
    clearTimeout(timer);
  }
};

const consultarFestivoFecha = async ({ fecha = new Date(), pais = FESTIVO_PAIS_DEFAULT, forzar = false } = {}) => {
  const fechaStr = obtenerFechaLocal(fecha);
  const anioNum = Number(fechaStr.slice(0, 4));
  const data = await obtenerFestivosAnio({ anio: anioNum, pais, forzar });
  const coincidencia = data.festivos.find((f) => f.fecha === fechaStr) || null;

  return {
    fecha: fechaStr,
    pais: data.pais,
    es_festivo: Boolean(coincidencia),
    festivo: coincidencia,
    desde_cache: data.desde_cache
  };
};

module.exports = {
  obtenerFestivosAnio,
  consultarFestivoFecha
};