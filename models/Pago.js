const mongoose = require('mongoose');
const { CATEGORIAS_INSUMO } = require('../constants/categoriasInsumo');

const InsumoDetalleSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  // Categoría física del insumo en almacén (Marisco, Cerveza, etc.), no la
  // categoría contable del gasto general del pago (categoria_gasto).
  categoria: { type: String, required: true, enum: CATEGORIAS_INSUMO },
  cantidad: { type: Number, required: true, min: 0 },
  unidad: { type: String, required: true, trim: true },
  precio_unitario: { type: Number, required: true, min: 0 },
  subtotal: { type: Number, required: true, min: 0 }
});

const PagoSchema = new mongoose.Schema({
  tipo_proveedor: {
    type: String,
    required: true,
    enum: ['Proveedor Registrado', 'Mercado Local', 'Supermercado']
  },
  proveedor: { type: String, required: true, trim: true },
  categoria_gasto: {
    type: String,
    required: true,
    enum: ['Materia prima', 'Insumos de cocina', 'bebidas', 'desechable', 'Limpieza']
  },
  monto_total: { type: Number, required: true, min: 0 },
  insumos: [InsumoDetalleSchema],
  fecha: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Pago', PagoSchema);