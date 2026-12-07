const CLIMA_LAT = Number(process.env.CLIMA_LAT || 19.785);
const CLIMA_LON = Number(process.env.CLIMA_LON || -98.555);
const CLIMA_TZ = process.env.CLIMA_TZ || 'America/Mexico_City';
const CLIMA_TIMEOUT_MS = Number(process.env.CLIMA_TIMEOUT_MS || 8000);
const CACHE_TTL_MS = Number(process.env.CLIMA_CACHE_TTL_MS || 10 * 60 * 1000); // 10 min

let cacheClima = {
  expiraEn: 0,
  datos: null
};

const interpretarCodigoClima = (code) => {
  const mapa = {
    0: 'Despejado',
    1: 'Mayormente despejado',
    2: 'Parcialmente nublado',
    3: 'Nublado',
    45: 'Niebla',
    48: 'Niebla con escarcha',
    51: 'Llovizna ligera',
    53: 'Llovizna moderada',
    55: 'Llovizna densa',
    61: 'Lluvia ligera',
    63: 'Lluvia moderada',
    65: 'Lluvia fuerte',
    80: 'Chubascos ligeros',
    81: 'Chubascos moderados',
    82: 'Chubascos fuertes',
    95: 'Tormenta eléctrica'
  };
  return mapa[code] || 'Condición variable';
};

const obtenerClimaActual = async ({ lat = CLIMA_LAT, lon = CLIMA_LON, forzar = false } = {}) => {
  const latNum = Number(lat);
  const lonNum = Number(lon);

  if (Number.isNaN(latNum) || Number.isNaN(lonNum)) {
    const err = new Error('Latitud y longitud de clima no válidas.');
    err.status = 400;
    throw err;
  }

  const claveCache = `${latNum.toFixed(4)},${lonNum.toFixed(4)}`;
  const ahora = Date.now();

  if (!forzar && cacheClima.datos && cacheClima.clave === claveCache && ahora < cacheClima.expiraEn) {
    return { ...cacheClima.datos, desde_cache: true };
  }

  const params = new URLSearchParams({
    latitude: String(latNum),
    longitude: String(lonNum),
    current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
    timezone: CLIMA_TZ
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIMA_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });

    if (!response.ok) {
      const err = new Error(`Open-Meteo respondió con estado ${response.status}`);
      err.status = 502;
      throw err;
    }

    const raw = await response.json();
    const actual = raw.current || {};
    const codigo = actual.weather_code;

    const payload = {
      proveedor: 'open-meteo',
      coordenadas: {
        latitud: latNum,
        longitud: lonNum,
        zona_horaria: raw.timezone || CLIMA_TZ
      },
      actualizado_en: actual.time || new Date().toISOString(),
      temperatura_c: actual.temperature_2m ?? null,
      humedad_relativa_pct: actual.relative_humidity_2m ?? null,
      precipitacion_mm: actual.precipitation ?? 0,
      viento_kmh: actual.wind_speed_10m ?? null,
      codigo_clima: codigo ?? null,
      condicion: interpretarCodigoClima(codigo)
    };

    cacheClima = {
      clave: claveCache,
      expiraEn: ahora + CACHE_TTL_MS,
      datos: payload
    };

    return { ...payload, desde_cache: false };
  } catch (error) {
    if (cacheClima.datos && cacheClima.clave === claveCache) {
      return {
        ...cacheClima.datos,
        desde_cache: true,
        aviso: 'Respuesta servida desde caché por fallo o demora en Open-Meteo.'
      };
    }

    if (error.name === 'AbortError') {
      const err = new Error('Tiempo de espera agotado al consultar Open-Meteo.');
      err.status = 504;
      throw err;
    }

    const err = new Error(error.message || 'Error al consultar el servicio de clima.');
    err.status = error.status || 502;
    throw err;
  } finally {
    clearTimeout(timer);
  }
};

module.exports = {
  obtenerClimaActual
};