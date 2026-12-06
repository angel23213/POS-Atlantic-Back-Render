const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  descripcion: { type: String, required: true, trim: true },
  costo_elaboracion: { type: Number, required: true, min: 0 },
  precio: { type: Number, required: true, min: 0 },
  inventario: { type: Number, required: true, min: 0 },
  categoria: { type: String, required: true, trim: true },
  imagen: { type: String, default: '' }, 
  activo: { type: Boolean, default: true },
  fecha_registro: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', ProductSchema);