const mongoose = require('mongoose');
const { MESA_MAXIMA } = require('../constants/mesa');

const OrderItemSchema = new mongoose.Schema({
  producto_id: { type: Number, required: true, min: 1 },
  nombre: { type: String, required: true },
  cantidad: { type: Number, required: true, min: 1 },
  precio_historico: { type: Number, required: true, min: 0 },
  costo_historico: { type: Number, required: true, min: 0 },
  preparacion: { type: String, default: '' },
  notas: { type: String, default: '' }
});

const OrderSchema = new mongoose.Schema({
  mesa: { type: Number, required: true, min: 1, max: MESA_MAXIMA },
  vendedor_id: { type: String, required: true },
  vendedor_nombre: { type: String, required: true },
  mesero: { type: String, required: true }, // Compatibilidad con clientes existentes
  status: { type: String, required: true, enum: ['activo', 'finalizado'], default: 'activo' },
  productos: [OrderItemSchema],
  descuento: { type: Number, default: 0, enum: [0, 5, 10, 20, 50, 100] },
  total: { type: Number, required: true, default: 0 },
  fecha_creacion: { type: Date, default: Date.now },
  fecha_finalizacion: { type: Date }
});

OrderSchema.index(
  { mesa: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'activo' } }
);

module.exports = mongoose.model('Order', OrderSchema);