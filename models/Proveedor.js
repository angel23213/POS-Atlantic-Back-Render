// models/Proveedor.js
const mongoose = require('mongoose');

const ProveedorSchema = new mongoose.Schema({
  nombre_comercial: { type: String, required: true, trim: true },
  tipo_proveedor: { type: String, required: true, trim: true },
  nombre_contacto: { type: String, required: true, trim: true },
  telefono: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  dias_entrega: [{ type: String, trim: true }],
  activo: { type: Boolean, default: true },
  fecha_registro: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Proveedor', ProveedorSchema);