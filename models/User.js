// models/User.js
const mongoose = require('mongoose');
const { ROLES } = require('../constants/roles');

const UserSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  nombre: { type: String, required: true, trim: true },
  rol: { type: String, enum: ROLES, default: 'vendedor', required: true },
  activo: { type: Boolean, default: true },
  fecha_registro: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);