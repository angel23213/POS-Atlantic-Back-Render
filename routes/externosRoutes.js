const express = require('express');
const router = express.Router();
const { obtenerClimaActual } = require('../services/climaService');
const { obtenerTipoCambio } = require('../services/divisasService');
const { consultarFestivoFecha, obtenerFestivosAnio } = require('../services/festivosService');

// GET /api/externos/clima?lat=...&lon=...&forzar=true
router.get('/clima', async (req, res) => {
  try {
    const { lat, lon, forzar } = req.query;
    const clima = await obtenerClimaActual({
      lat: lat !== undefined ? lat : undefined,
      lon: lon !== undefined ? lon : undefined,
      forzar: forzar === 'true'
    });
    res.status(200).json(clima);
  } catch (error) {
    console.error('Error en GET /api/externos/clima:', error);
    res.status(error.status || 500).json({
      mensaje: error.message || 'No se pudo obtener el clima.'
    });
  }
});

// GET /api/externos/divisas?base=MXN&simbolos=USD&forzar=true
router.get('/divisas', async (req, res) => {
  try {
    const { base, simbolos, forzar } = req.query;
    const divisas = await obtenerTipoCambio({
      base: base !== undefined ? base : undefined,
      simbolos: simbolos !== undefined ? simbolos : undefined,
      forzar: forzar === 'true'
    });
    res.status(200).json(divisas);
  } catch (error) {
    console.error('Error en GET /api/externos/divisas:', error);
    res.status(error.status || 500).json({
      mensaje: error.message || 'No se pudo obtener el tipo de cambio.'
    });
  }
});

router.get('/festivos', async (req, res) => {
  try {
    const { fecha, pais, todos, forzar } = req.query;
    const resultado =
      todos === 'true'
        ? await obtenerFestivosAnio({
            anio: fecha ? new Date(fecha).getFullYear() : undefined,
            pais: pais !== undefined ? pais : undefined,
            forzar: forzar === 'true'
          })
        : await consultarFestivoFecha({
            fecha: fecha || new Date(),
            pais: pais !== undefined ? pais : undefined,
            forzar: forzar === 'true'
          });

    res.status(200).json(resultado);
  } catch (error) {
    console.error('Error en GET /api/externos/festivos:', error);
    res.status(error.status || 500).json({
      mensaje: error.message || 'No se pudieron consultar los días festivos.'
    });
  }
});

module.exports = router;