const printerService = require('../services/printer_service');

// Estado del módulo de impresión: interruptor + tickets pendientes en cola
exports.getEstado = async (req, res) => {
  try {
    const cola = await printerService.estadoCola();
    res.status(200).json({
      impresion_habilitada: printerService.impresionHabilitada(),
      cola
    });
  } catch (error) {
    console.error('Error al consultar el estado de impresión:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al consultar el estado de impresión.' });
  }
};

// Encender / apagar la impresión de tickets (Admin)
exports.setHabilitada = async (req, res) => {
  try {
    const { habilitada } = req.body;
    if (typeof habilitada !== 'boolean') {
      return res.status(400).json({ mensaje: "El campo 'habilitada' debe ser true o false." });
    }

    const nuevoValor = printerService.setImpresionHabilitada(habilitada);
    res.status(200).json({
      mensaje: nuevoValor
        ? 'Impresión de tickets habilitada.'
        : 'Impresión de tickets deshabilitada. Los pedidos se seguirán registrando sin mandar nada a la impresora.',
      impresion_habilitada: nuevoValor
    });
  } catch (error) {
    console.error('Error al cambiar el estado de impresión:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al cambiar el estado de impresión.' });
  }
};

// Cancelar todos los tickets pendientes en la cola de Windows (Admin)
exports.cancelarCola = async (req, res) => {
  try {
    const resultado = await printerService.cancelarCola();
    if (!resultado.exito) {
      return res.status(400).json({ mensaje: resultado.mensaje });
    }
    res.status(200).json({ mensaje: resultado.mensaje, cancelados: resultado.cancelados });
  } catch (error) {
    console.error('Error al cancelar la cola de impresión:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al cancelar la cola de impresión.' });
  }
};
