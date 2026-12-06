const Insumo = require('../models/Insumo');

// Obtener existencias del almacén (Admin)
exports.getInsumos = async (req, res) => {
  try {
    const { categoria } = req.query;
    const query = {};
    if (categoria) {
      query.categoria = categoria;
    }
    const insumos = await Insumo.find(query).sort({ categoria: 1, nombre: 1 });
    res.status(200).json(insumos);
  } catch (error) {
    console.error('Error al obtener inventario:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al obtener inventario.' });
  }
};

// Ajuste manual de stock (Mermas / Ajuste Físico) (Admin)
exports.adjustStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { cantidad, tipo_ajuste, motivo } = req.body;

    if (cantidad === undefined || !tipo_ajuste || !motivo) {
      return res.status(400).json({ mensaje: 'Los campos cantidad, tipo_ajuste y motivo son obligatorios.' });
    }

    const cantidadAjustada = parseFloat(cantidad);
    if (isNaN(cantidadAjustada) || cantidadAjustada <= 0) {
      return res.status(400).json({ mensaje: 'La cantidad a ajustar debe ser un valor numérico mayor que cero.' });
    }

    // Validación T-10: Justificación obligatoria de mínimo 10 caracteres
    if (motivo.trim().length < 10) {
      return res.status(400).json({ 
        mensaje: 'Debe capturar una justificación escrita válida de al menos 10 caracteres explicativos (T-10).' 
      });
    }

    if (tipo_ajuste !== 'Entrada' && tipo_ajuste !== 'Salida') {
      return res.status(400).json({ mensaje: "El tipo de ajuste debe ser obligatoriamente 'Entrada' o 'Salida'." });
    }

    const insumo = await Insumo.findById(id);
    if (!insumo) {
      return res.status(404).json({ mensaje: 'Insumo no encontrado en almacén.' });
    }

    if (tipo_ajuste === 'Salida') {
      if (insumo.stock_actual < cantidadAjustada) {
        return res.status(400).json({ 
          mensaje: `Ajuste denegado: Stock actual insuficiente. Existencias: ${insumo.stock_actual}, Solicitado: ${cantidadAjustada}.` 
        });
      }
      insumo.stock_actual -= cantidadAjustada;
    } else {
      insumo.stock_actual += cantidadAjustada;
    }

    insumo.ultima_actualizacion = Date.now();
    await insumo.save();

    console.log(`[Bitácora de Ajuste] Insumo: ${insumo.nombre} | Tipo: ${tipo_ajuste} | Cantidad: ${cantidadAjustada} | Motivo: ${motivo}`);

    res.status(200).json({ 
      mensaje: 'Ajuste manual de inventario registrado con éxito.', 
      insumo 
    });
  } catch (error) {
    console.error('Error al realizar ajuste de stock:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al realizar ajuste de stock.' });
  }
};
