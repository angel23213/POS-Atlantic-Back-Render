const Product = require('../models/Product');
const { obtenerCatalogoProductos } = require('../services/productos_service');

// Alta de producto (Admin)
exports.createProduct = async (req, res) => {
  try {
    const { nombre, descripcion, costo_elaboracion, precio, inventario, categoria } = req.body;

    if (
      !nombre ||
      !descripcion ||
      costo_elaboracion === undefined ||
      precio === undefined ||
      inventario === undefined ||
      !categoria
    ) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios.' });
    }

    const numCosto = Number(costo_elaboracion);
    const numPrecio = Number(precio);
    const numInventario = Number(inventario);

    if ([numCosto, numPrecio, numInventario].some((v) => Number.isNaN(v))) {
      return res.status(400).json({
        mensaje: 'El costo, precio e inventario deben ser valores numéricos válidos.'
      });
    }

    if (numCosto < 0 || numPrecio < 0 || numInventario < 0) {
      return res.status(400).json({
        mensaje: 'El costo, precio e inventario no pueden ser valores negativos.'
      });
    }

    if (numCosto > numPrecio) {
      return res.status(400).json({
        mensaje: 'El precio no puede ser menor al costo de elaboración.'
      });
    }

    let imagenRuta = '';
    if (req.file) {
      imagenRuta = `/uploads/${req.file.filename}`;
    }

    const newProduct = new Product({
      nombre,
      descripcion,
      costo_elaboracion: numCosto,
      precio: numPrecio,
      inventario: numInventario,
      categoria,
      imagen: imagenRuta
    });

    await newProduct.save();
    res.status(201).json({ mensaje: 'Producto creado exitosamente.', producto: newProduct });
  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al crear producto.' });
  }
};

// Consulta general desde FastAPI / Supabase (pública para menú)
exports.getProducts = async (req, res) => {
  try {
    const { categoria, buscar } = req.query;
    let productos = await obtenerCatalogoProductos({
      soloActivos: true,
      buscar: buscar || ''
    });

    if (categoria) {
      const catFiltro = String(categoria).trim().toLowerCase();
      productos = productos.filter((prod) => {
        const catNombre = String(
          prod.categoria_nombre ||
            prod.categoria?.nombre ||
            prod.categoria ||
            ''
        ).toLowerCase();
        return catNombre.includes(catFiltro);
      });
    }

    res.status(200).json(productos);
  } catch (error) {
    console.error('Error al obtener productos desde FastAPI:', error);
    res.status(error.status || 500).json({
      mensaje: error.message || 'Error interno del servidor al obtener productos.'
    });
  }
};

// Consulta individual por ID numérico desde FastAPI / Supabase
exports.getProductById = async (req, res) => {
  try {
    const productoId = Number(req.params.id);
    if (!Number.isInteger(productoId) || productoId <= 0) {
      return res.status(400).json({ mensaje: 'El identificador del producto debe ser un entero positivo.' });
    }

    const productos = await obtenerCatalogoProductos({ soloActivos: true });
    const producto = productos.find((p) => Number(p.id) === productoId);

    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado o inactivo.' });
    }

    res.status(200).json(producto);
  } catch (error) {
    console.error('Error al obtener producto desde FastAPI:', error);
    res.status(error.status || 500).json({
      mensaje: error.message || 'Error interno del servidor al obtener producto.'
    });
  }
};

// Modificación de producto (Admin)
exports.updateProduct = async (req, res) => {
  try {
    const productoActual = await Product.findOne({ _id: req.params.id, activo: true });
    if (!productoActual) {
      return res.status(404).json({ mensaje: 'Producto no encontrado o inactivo.' });
    }

    const { nombre, descripcion, costo_elaboracion, precio, inventario, categoria } = req.body;

    const numCosto =
      costo_elaboracion !== undefined && costo_elaboracion !== ''
        ? Number(costo_elaboracion)
        : undefined;
    const numPrecio =
      precio !== undefined && precio !== '' ? Number(precio) : undefined;
    const numInventario =
      inventario !== undefined && inventario !== '' ? Number(inventario) : undefined;

    if (numCosto !== undefined && (isNaN(numCosto) || numCosto < 0)) {
      return res.status(400).json({ mensaje: 'El costo de elaboración no puede ser negativo.' });
    }
    if (numPrecio !== undefined && (isNaN(numPrecio) || numPrecio < 0)) {
      return res.status(400).json({ mensaje: 'El precio no puede ser negativo.' });
    }
    if (numInventario !== undefined && (isNaN(numInventario) || numInventario < 0)) {
      return res.status(400).json({ mensaje: 'El inventario no puede ser negativo.' });
    }

    const costoEfectivo = numCosto !== undefined ? numCosto : productoActual.costo_elaboracion;
    const precioEfectivo = numPrecio !== undefined ? numPrecio : productoActual.precio;
    if (costoEfectivo > precioEfectivo) {
      return res.status(400).json({
        mensaje: 'El precio no puede ser menor al costo de elaboración.'
      });
    }

    const updateData = {};
    if (nombre) updateData.nombre = nombre;
    if (descripcion) updateData.descripcion = descripcion;
    if (numCosto !== undefined) updateData.costo_elaboracion = numCosto;
    if (numPrecio !== undefined) updateData.precio = numPrecio;
    if (numInventario !== undefined) updateData.inventario = numInventario;
    if (categoria) updateData.categoria = categoria;

    if (req.file) {
      updateData.imagen = `/uploads/${req.file.filename}`;
    }

    const updatedProduct = await Product.findOneAndUpdate(
      { _id: req.params.id, activo: true },
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({ mensaje: 'Producto no encontrado o inactivo.' });
    }

    res.status(200).json({ mensaje: 'Producto actualizado exitosamente.', producto: updatedProduct });
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al actualizar producto.' });
  }
};

// Baja lógica (Admin)
exports.deleteProduct = async (req, res) => {
  try {
    const deletedProduct = await Product.findOneAndUpdate(
      { _id: req.params.id, activo: true },
      { activo: false },
      { new: true }
    );

    if (!deletedProduct) {
      return res.status(404).json({ mensaje: 'Producto no encontrado o ya ha sido dado de baja.' });
    }

    res.status(200).json({ mensaje: 'Producto dado de baja exitosamente (baja lógica).' });
  } catch (error) {
    console.error('Error al dar de baja producto:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al dar de baja producto.' });
  }
};

// Operación de Venta: Descuenta stock (Meseros y Administradores)
exports.sellProduct = async (req, res) => {
  try {
    const cantidadAVender = parseInt(req.body.cantidad) || 1;

    if (cantidadAVender <= 0) {
      return res.status(400).json({ mensaje: 'La cantidad a vender debe ser mayor que cero.' });
    }

    const product = await Product.findOne({ _id: req.params.id, activo: true });

    if (!product) {
      return res.status(404).json({ mensaje: 'Producto no encontrado o inactivo.' });
    }

    if (product.inventario < cantidadAVender) {
      return res.status(400).json({
        mensaje: `No hay suficiente stock. Inventario disponible: ${product.inventario}, solicitado: ${cantidadAVender}.`
      });
    }

    const updatedProduct = await Product.findOneAndUpdate(
      { _id: req.params.id, activo: true, inventario: { $gte: cantidadAVender } },
      { $inc: { inventario: -cantidadAVender } },
      { new: true }
    );

    if (!updatedProduct) {
      return res.status(400).json({
        mensaje: 'Error de concurrencia o stock insuficiente al procesar la venta.'
      });
    }

    res.status(200).json({
      mensaje: 'Venta procesada exitosamente. Stock actualizado.',
      producto: updatedProduct
    });
  } catch (error) {
    console.error('Error al procesar la venta del producto:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al procesar la venta.' });
  }
};