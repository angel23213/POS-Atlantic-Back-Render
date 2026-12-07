const { obtenerClimaActual } = require('./climaService');
const { obtenerTipoCambio } = require('./divisasService');
const { consultarFestivoFecha } = require('./festivosService');

const obtenerContextoReporte = async ({ base = 'MXN', destino = 'USD', fecha = new Date() } = {}) => {
  const [resClima, resDivisa, resFestivo] = await Promise.allSettled([
    obtenerClimaActual(),
    obtenerTipoCambio({ base, simbolos: destino }),
    consultarFestivoFecha({ fecha })
  ]);

  const clima =
    resClima.status === 'fulfilled'
      ? {
          disponible: true,
          condicion: resClima.value.condicion,
          temperatura_c: resClima.value.temperatura_c,
          lluvia_mm: resClima.value.precipitacion_mm
        }
      : { disponible: false, resumen: 'Clima no disponible' };

  const tasa = resDivisa.status === 'fulfilled' ? resDivisa.value.tasas?.[destino] ?? null : null;
  const divisas =
    tasa !== null
      ? { disponible: true, base, destino, tasa }
      : { disponible: false, base, destino, resumen: 'Tipo de cambio no disponible' };

  const festivo =
    resFestivo.status === 'fulfilled'
      ? {
          disponible: true,
          es_festivo: resFestivo.value.es_festivo,
          nombre: resFestivo.value.festivo?.nombre || null
        }
      : { disponible: false, es_festivo: false, resumen: 'Festivo no disponible' };

  const textoFestivo = festivo.disponible
    ? festivo.es_festivo
      ? `Festivo: ${festivo.nombre}`
      : 'Jornada regular (no festivo)'
    : festivo.resumen;

  const lineaResumen = [
    clima.disponible
      ? `Clima: ${clima.condicion} (${clima.temperatura_c}°C, lluvia ${clima.lluvia_mm} mm)`
      : clima.resumen,
    divisas.disponible
      ? `Tipo de cambio (${base}->${destino}): ${divisas.tasa}`
      : divisas.resumen,
    textoFestivo
  ].join(' | ');

  return { clima, divisas, festivo, lineaResumen };
};

module.exports = { obtenerContextoReporte };