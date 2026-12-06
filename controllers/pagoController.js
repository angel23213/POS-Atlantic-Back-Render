const Pago = require('../models/Pago');
const Insumo = require('../models/Insumo');
// Asegúrate de que el nombre del archivo en constants/ coincida exactamente
const { CATEGORIAS_INSUMO } = require('../constants/categoriasInsumo');

// Registrar un pago (Admin)
exports.createPago = async (req, res) => {
  try {
    const { tipo_proveedor, proveedor, categoria_gasto, monto_total, insumos } = req.body;

    if (!tipo_proveedor || !proveedor || !categoria_gasto || monto_total === undefined) {
      return res.status(400).json({ mensaje: 'Todos los campos básicos del pago son obligatorios.' });
    }

    const numMontoTotal = Number(monto_total);
    if (Number.isNaN(numMontoTotal) || numMontoTotal < 0) {
      return res.status(400).json({ mensaje: 'El monto total no puede ser un valor negativo ni inválido.' });
    }

    // Validación T-07: Consistencia de montos e insumos
    if (Array.isArray(insumos) && insumos.length > 0) {
      let sumaSubtotales = 0;
      for (const insumo of insumos) {
        if (
          !insumo.nombre ||
          insumo.cantidad === undefined ||
          !insumo.unidad ||
          insumo.precio_unitario === undefined ||
          !insumo.categoria
        ) {
          return res.status(400).json({
            mensaje:
              'Todos los campos del insumo (incluida la categoría de almacén) son obligatorios al detallar la compra (T-09).'
          });
        }

        if (!CATEGORIAS_INSUMO.includes(insumo.categoria)) {
          return res.status(400).json({
            mensaje: `Categoría de insumo no válida: "${insumo.categoria}". Debe ser una de: ${CATEGORIAS_INSUMO.join(', ')}.`
          });
        }

        const cantNum = Number(insumo.cantidad);
        const precioNum = Number(insumo.precio_unitario);

        if (Number.isNaN(cantNum) || Number.isNaN(precioNum) || cantNum < 0 || precioNum < 0) {
          return res.status(400).json({
            mensaje: 'La cantidad y precio unitario del insumo no pueden ser negativos ni inválidos (T-08).'
          });
        }

        insumo.cantidad = cantNum;
        insumo.precio_unitario = precioNum;
        insumo.subtotal = cantNum * precioNum;
        sumaSubtotales += insumo.subtotal;
      }

      if (Math.abs(numMontoTotal - sumaSubtotales) > 0.01) {
        return res.status(400).json({
          mensaje: `El monto total ($${numMontoTotal}) debe coincidir de manera exacta con la suma de los subtotales de los insumos ($${sumaSubtotales.toFixed(2)}) (T-07).`
        });
      }
    }

    const nuevoPago = new Pago({
      tipo_proveedor,
      proveedor,
      categoria_gasto,
      monto_total: numMontoTotal,
      insumos: insumos || []
    });

    await nuevoPago.save();

    // F-05: Sincronización Automática con el Inventario de Insumos
    if (Array.isArray(insumos) && insumos.length > 0) {
      for (const item of insumos) {
        const insumoDB = await Insumo.findOne({ nombre: new RegExp(`^${item.nombre}$`, 'i') });

        if (insumoDB) {
          const viejoStock = insumoDB.stock_actual;
          const viejoCosto = insumoDB.costo_promedio;
          const nuevoStock = viejoStock + item.cantidad;

          let nuevoCosto = item.precio_unitario;
          if (nuevoStock > 0) {
            nuevoCosto = ((viejoStock * viejoCosto) + (item.cantidad * item.precio_unitario)) / nuevoStock;
          }

          insumoDB.stock_actual = nuevoStock;
          insumoDB.costo_promedio = nuevoCosto;
          insumoDB.categoria = item.categoria;
          insumoDB.ultima_actualizacion = Date.now();
          await insumoDB.save();
        } else {
          const nuevoInsumo = new Insumo({
            nombre: item.nombre,
            categoria: item.categoria,
            stock_actual: item.cantidad,
            stock_minimo: 5,
            unidad_medida: item.unidad,
            costo_promedio: item.precio_unitario,
            ultima_actualizacion: Date.now()
          });
          await nuevoInsumo.save();
        }
      }
    }

    res.status(201).json({
      mensaje: 'Pago registrado y stock de inventario sincronizado con éxito.',
      pago: nuevoPago
    });
  } catch (error) {
    console.error('Error al registrar pago:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al registrar pago.' });
  }
};

// Obtener pagos del día en curso (Admin)
exports.getPagosDelDia = async (req, res) => {
  try {
    const inicioDia = new Date();
    inicioDia.setHours(0, 0, 0, 0);

    const finDia = new Date();
    finDia.setHours(23, 59, 59, 999);

    const pagos = await Pago.find({
      fecha: { $gte: inicioDia, $lte: finDia }
    });

    res.status(200).json(pagos);
  } catch (error) {
    console.error('Error al obtener pagos:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al obtener egresos del día.' });
  }
};