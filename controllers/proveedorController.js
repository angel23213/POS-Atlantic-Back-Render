const Proveedor = require('../models/Proveedor');

// Crear proveedor (Admin)
exports.createProveedor = async (req, res) => {
  try {
    const { nombre_comercial, tipo_proveedor, nombre_contacto, telefono, email, dias_entrega } = req.body;

    if (!nombre_comercial || !tipo_proveedor || !nombre_contacto || !telefono || !email) {
      return res.status(400).json({ mensaje: 'Todos los campos básicos del proveedor son obligatorios.' });
    }

    // Validar teléfono de 10 dígitos (T-06)
    if (!/^\d{10}$/.test(telefono)) {
      return res.status(400).json({ mensaje: 'El teléfono del proveedor debe contener exactamente 10 dígitos numéricos.' });
    }

    const nuevoProveedor = new Proveedor({
      nombre_comercial,
      tipo_proveedor,
      nombre_contacto,
      telefono,
      email,
      dias_entrega: dias_entrega || []
    });

    await nuevoProveedor.save();
    res.status(201).json({ mensaje: 'Proveedor registrado exitosamente.', proveedor: nuevoProveedor });
  } catch (error) {
    console.error('Error al crear proveedor:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al registrar proveedor.' });
  }
};

// Obtener todos los proveedores (Admin)
exports.getProveedores = async (req, res) => {
  try {
    const proveedores = await Proveedor.find({ activo: true });
    res.status(200).json(proveedores);
  } catch (error) {
    console.error('Error al obtener proveedores:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al obtener proveedores.' });
  }
};

// Modificar proveedor (Admin)
exports.updateProveedor = async (req, res) => {
  try {
    const { nombre_comercial, tipo_proveedor, nombre_contacto, telefono, email, dias_entrega } = req.body;

    if (telefono && !/^\d{10}$/.test(telefono)) {
      return res.status(400).json({ mensaje: 'El teléfono del proveedor debe contener exactamente 10 dígitos numéricos.' });
    }

    const proveedorActualizado = await Proveedor.findOneAndUpdate(
      { _id: req.params.id, activo: true },
      { nombre_comercial, tipo_proveedor, nombre_contacto, telefono, email, dias_entrega },
      { new: true, runValidators: true }
    );

    if (!proveedorActualizado) {
      return res.status(404).json({ mensaje: 'Proveedor no encontrado o inactivo.' });
    }

    res.status(200).json({ mensaje: 'Proveedor actualizado exitosamente.', proveedor: proveedorActualizado });
  } catch (error) {
    console.error('Error al actualizar proveedor:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al actualizar proveedor.' });
  }
};

// Baja lógica de proveedor (Admin)
exports.deleteProveedor = async (req, res) => {
  try {
    // F-07: Impedir la eliminación si el proveedor tiene compras asociadas (la validación real de integridad se puede delegar en el flujo o verificar de forma simple contra los pagos registrados)
    const Pago = require('../models/Pago');
    const pagosExistentes = await Pago.findOne({ proveedor: req.params.id });
    if (pagosExistentes) {
      return res.status(400).json({ 
        mensaje: 'Integridad referencial: No se puede dar de baja al proveedor porque tiene pagos o facturas asociadas en el sistema.' 
      });
    }

    const proveedorEliminado = await Proveedor.findOneAndUpdate(
      { _id: req.params.id, activo: true },
      { activo: false },
      { new: true }
    );

    if (!proveedorEliminado) {
      return res.status(404).json({ mensaje: 'Proveedor no encontrado o ya inactivo.' });
    }

    res.status(200).json({ mensaje: 'Proveedor dado de baja exitosamente (baja lógica).' });
  } catch (error) {
    console.error('Error al dar de baja proveedor:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al dar de baja proveedor.' });
  }
};
