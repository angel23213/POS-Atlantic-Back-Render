const mongoose = require('mongoose');
const { CATEGORIAS_INSUMO } = require('../constants/categoriasInsumo');

const InsumoSchema = new mongoose.Schema({
  nombre: { type: String, required: true, unique: true, trim: true },
  // Categoría física del almacén (Marisco, Cerveza, Verduras...), no la
  // categoría contable del gasto (ver Pago.categoria_gasto).
  categoria: {
    type: String,
    required: true,
    enum: CATEGORIAS_INSUMO
  },
  stock_actual: { type: Number, required: true, default: 0, min: 0 },
  stock_minimo: { type: Number, required: true, default: 0, min: 0 },
  unidad_medida: { type: String, required: true, trim: true },
  costo_promedio: { type: Number, required: true, default: 0, min: 0 },
  ultima_actualizacion: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Insumo', InsumoSchema);