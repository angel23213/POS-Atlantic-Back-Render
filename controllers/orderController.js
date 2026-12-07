const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Pago = require('../models/Pago');
const printerService = require('../services/printer_service');
const pdfGenerator = require('../services/pdf_generator');
const { obtenerContextoReporte } = require('../services/contextoReporteService');
const {
  obtenerCatalogoProductos,
  descontarInventarioRemoto,
  revertirInventarioRemoto
} = require('../services/productos_service');
const { MESA_MAXIMA } = require('../constants/mesa');

const obtenerRolOperativo = (usuario) =>
  usuario && usuario.rol === 'administrador' ? 'administrador' : 'vendedor';

/**
 * Valida una lista de platillos solicitados contra el catálogo de FastAPI
 * SIN descontar inventario todavía.
 */
const validarPlatillos = async (productos, { esAdicional = false } = {}) => {
  const items = [];
  const comandasCocina = [];
  const comandasBarra = [];

  const catalogo = await obtenerCatalogoProductos({ soloActivos: true });
  const mapaProductos = new Map();
  for (const prod of catalogo) {
    mapaProductos.set(Number(prod.id), prod);
  }

  const solicitadoPorProducto = new Map();

  for (const item of productos) {
    const cantidad = parseInt(item.cantidad, 10);
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      return {
        error: {
          status: 400,
          mensaje: 'La cantidad de cada platillo debe ser un número entero mayor a cero.'
        }
      };
    }

    const productoId = Number(item.producto_id ?? item.producto);
    if (!Number.isInteger(productoId) || productoId <= 0) {
      return {
        error: {
          status: 400,
          mensaje: 'Uno de los platillos enviados tiene un identificador de producto inválido.'
        }
      };
    }

    const productoDB = mapaProductos.get(productoId);
    if (!productoDB || productoDB.activo === false) {
      return {
        error: {
          status: 404,
          mensaje: `El platillo con ID ${productoId} no está disponible o está inactivo en el menú.`
        }
      };
    }

    const acumulado = (solicitadoPorProducto.get(productoId) || 0) + cantidad;
    solicitadoPorProducto.set(productoId, acumulado);

    const stockDisponible = Number(productoDB.inventario ?? 0);
    if (stockDisponible < acumulado) {
      return {
        error: {
          status: 400,
          mensaje: `Stock insuficiente para "${productoDB.nombre}". Disponible: ${stockDisponible}, Solicitado: ${acumulado}.`
        }
      };
    }

    let precioHistorico = Number(productoDB.precio ?? 0);
    const costoHistorico = Number(productoDB.costo_elaboracion ?? 0);

    const categoriaNombre = String(
      productoDB.categoria_nombre ||
        productoDB.categoria?.nombre ||
        productoDB.categoria ||
        ''
    );

    const prepStr = String(item.preparacion || '');

    // Si el producto trae presentaciones activas desde FastAPI, aplica su incremento si coincide
    let aplicoPresentacion = false;
    if (Array.isArray(productoDB.presentaciones) && prepStr) {
      const presMatch = productoDB.presentaciones.find(
        (p) =>
          p.activo !== false &&
          p.etiqueta_tamanio &&
          prepStr.toLowerCase().includes(String(p.etiqueta_tamanio).toLowerCase())
      );
      if (presMatch) {
        precioHistorico += Number(presMatch.incremento_precio ?? 0);
        aplicoPresentacion = true;
      }
    }

    // Respaldo para tamaño de Mojarras si no vino resuelto en presentaciones
    if (!aplicoPresentacion && categoriaNombre.toLowerCase().includes('mojarra')) {
      if (prepStr.includes('Mediana')) {
        precioHistorico += 25.0;
      } else if (prepStr.includes('Grande')) {
        precioHistorico += 50.0;
      }
    }

    items.push({
      producto_id: productoId,
      nombre: productoDB.nombre,
      cantidad,
      precio_historico: precioHistorico,
      costo_historico: costoHistorico,
      preparacion: prepStr,
      notas: item.notas || ''
    });

    const sufijo = esAdicional ? ' (Adicional)' : '';
    const ticketItemText = `- [x${cantidad}] ${productoDB.nombre}${sufijo}${prepStr ? ` (${prepStr})` : ''}${item.notas ? ` [Notas: ${item.notas}]` : ''}\n`;

    const catLower = categoriaNombre.toLowerCase();
    if (
      catLower.includes('bebida') ||
      catLower.includes('frí') ||
      catLower.includes('frio') ||
      catLower.includes('barra')
    ) {
      comandasBarra.push(ticketItemText);
    } else {
      comandasCocina.push(ticketItemText);
    }
  }

  return { items, comandasCocina, comandasBarra };
};

/**
 * Descuenta el inventario en FastAPI (Supabase) y revierte lo ya descontado
 * si algún producto falla.
 */
const descontarInventario = async (items, { rol, referenciaOperacion }) => {
  const aplicados = [];

  for (const item of items) {
    try {
      await descontarInventarioRemoto({
        productoId: item.producto_id,
        cantidad: item.cantidad,
        rol,
        referenciaOperacion
      });
      aplicados.push(item);
    } catch (error) {
      for (const previo of aplicados) {
        try {
          await revertirInventarioRemoto({
            productoId: previo.producto_id,
            cantidad: previo.cantidad,
            rol,
            referenciaOperacion: `reversion_${referenciaOperacion}`
          });
        } catch (errReversion) {
          console.error(
            `Error al revertir stock del producto ${previo.producto_id}:`,
            errReversion.message
          );
        }
      }

      return {
        error: {
          status: error.status || 400,
          mensaje:
            error.message ||
            `Stock insuficiente para "${item.nombre}". Actualiza el menú e intenta de nuevo.`
        }
      };
    }
  }

  return { ok: true };
};

const revertirListaInventario = async (items, { rol, referenciaOperacion }) => {
  for (const item of items) {
    try {
      await revertirInventarioRemoto({
        productoId: item.producto_id,
        cantidad: item.cantidad,
        rol,
        referenciaOperacion
      });
    } catch (errReversion) {
      console.error(
        `Error crítico al revertir stock del producto ${item.producto_id}:`,
        errReversion.message
      );
    }
  }
};

// 1. Crear Pedido (Vendedor / Admin)
exports.createOrder = async (req, res) => {
  try {
    const { mesa, productos } = req.body;
    const vendedorId = String(req.user.uid || req.user.email);
    const vendedorNombre = req.user.nombre || req.user.email;
    const rolOperativo = obtenerRolOperativo(req.user);

    const mesaNum = Number(mesa);
    if (!Number.isInteger(mesaNum) || mesaNum <= 0 || mesaNum > MESA_MAXIMA) {
      return res.status(400).json({
        mensaje: `Debe especificar un número de mesa válido, entre 1 y ${MESA_MAXIMA}.`
      });
    }

    if (!Array.isArray(productos) || productos.length === 0) {
      return res.status(400).json({ mensaje: 'Debe añadir al menos un platillo al pedido.' });
    }

    const mesaYaActiva = await Order.findOne({ mesa: mesaNum, status: 'activo' });
    if (mesaYaActiva) {
      return res.status(409).json({
        mensaje: `La mesa ${mesaNum} ya tiene un pedido activo. Usa "Agregar Platillos" sobre esa comanda en lugar de crear una nueva.`
      });
    }

    // Fase 1: validar contra FastAPI antes de descontar inventario
    const validacion = await validarPlatillos(productos);
    if (validacion.error) {
      return res.status(validacion.error.status).json({ mensaje: validacion.error.mensaje });
    }

    const { items: itemsProcesados, comandasCocina, comandasBarra } = validacion;
    const refOp = `mesa-${mesaNum}-crear-${Date.now()}`;

    // Fase 2: descontar inventario en FastAPI/Supabase
    const descuentoStock = await descontarInventario(itemsProcesados, {
      rol: rolOperativo,
      referenciaOperacion: refOp
    });
    if (descuentoStock.error) {
      return res.status(descuentoStock.error.status).json({ mensaje: descuentoStock.error.mensaje });
    }

    const totalAcumulado = itemsProcesados.reduce(
      (suma, item) => suma + item.precio_historico * item.cantidad,
      0
    );

    // Fase 3: guardar pedido en MongoDB Atlas
    const nuevaOrden = new Order({
      mesa: mesaNum,
      vendedor_id: vendedorId,
      vendedor_nombre: vendedorNombre,
      mesero: vendedorNombre,
      status: 'activo',
      productos: itemsProcesados,
      total: totalAcumulado
    });

    try {
      await nuevaOrden.save();
    } catch (errorGuardado) {
      await revertirListaInventario(itemsProcesados, {
        rol: rolOperativo,
        referenciaOperacion: `rollback_mongo_${refOp}`
      });

      if (errorGuardado.code === 11000) {
        return res.status(409).json({
          mensaje: `La mesa ${mesaNum} ya tiene un pedido activo. Usa "Agregar Platillos" sobre esa comanda en lugar de crear una nueva.`
        });
      }

      throw errorGuardado;
    }

    try {
      if (comandasCocina.length > 0) {
        await printerService.printTicket(
          `Comanda Cocina - Mesa ${mesaNum}`,
          `Vendedor: ${vendedorNombre}\nPlatillos a Preparar:\n${comandasCocina.join('')}`
        );
      }
      if (comandasBarra.length > 0) {
        await printerService.printTicket(
          `Comanda Barra - Mesa ${mesaNum}`,
          `Vendedor: ${vendedorNombre}\nBebidas / Fríos a Servir:\n${comandasBarra.join('')}`
        );
      }
    } catch (errorImpresion) {
      console.error('El pedido se guardó pero falló la impresión:', errorImpresion.message);
    }

    res.status(201).json({ mensaje: 'Pedido registrado con éxito.', orden: nuevaOrden });
  } catch (error) {
    console.error('Error al crear pedido:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al crear pedido.' });
  }
};

// 2. Obtener Pedidos Activos (Vendedor / Admin)
exports.getActiveOrders = async (req, res) => {
  try {
    const ordenes = await Order.find({ status: 'activo' }).sort({ fecha_creacion: -1 });
    res.status(200).json(ordenes);
  } catch (error) {
    console.error('Error al obtener pedidos activos:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al obtener pedidos activos.' });
  }
};

// 3. Modificar Comanda Activa (Vendedor / Admin)
exports.updateOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { productosNuevos, imprimir } = req.body;
    const rolOperativo = obtenerRolOperativo(req.user);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ mensaje: 'El identificador de la comanda no es válido.' });
    }

    if (!Array.isArray(productosNuevos) || productosNuevos.length === 0) {
      return res.status(400).json({ mensaje: 'Debe especificar los nuevos productos a añadir.' });
    }

    const orden = await Order.findOne({ _id: id, status: 'activo' });
    if (!orden) {
      return res.status(404).json({ mensaje: 'El pedido no existe o ya ha sido finalizado/cobrado.' });
    }

    const validacion = await validarPlatillos(productosNuevos, { esAdicional: true });
    if (validacion.error) {
      return res.status(validacion.error.status).json({ mensaje: validacion.error.mensaje });
    }

    const { items: itemsNuevos, comandasCocina, comandasBarra } = validacion;
    const refOp = `orden-${id}-adicional-${Date.now()}`;

    const descuentoStock = await descontarInventario(itemsNuevos, {
      rol: rolOperativo,
      referenciaOperacion: refOp
    });
    if (descuentoStock.error) {
      return res.status(descuentoStock.error.status).json({ mensaje: descuentoStock.error.mensaje });
    }

    itemsNuevos.forEach((item) => {
      orden.total += item.precio_historico * item.cantidad;
      orden.productos.push(item);
    });

    try {
      await orden.save();
    } catch (errorGuardado) {
      await revertirListaInventario(itemsNuevos, {
        rol: rolOperativo,
        referenciaOperacion: `rollback_mongo_${refOp}`
      });
      throw errorGuardado;
    }

    try {
      if (imprimir !== false) {
        if (comandasCocina.length > 0) {
          await printerService.printTicket(
            `Adicional Cocina - Mesa ${orden.mesa}`,
            `Nuevos Insumos:\n${comandasCocina.join('')}`
          );
        }
        if (comandasBarra.length > 0) {
          await printerService.printTicket(
            `Adicional Barra - Mesa ${orden.mesa}`,
            `Nuevas Bebidas:\n${comandasBarra.join('')}`
          );
        }
      }
    } catch (errorImpresion) {
      console.error('La adición se guardó pero falló la impresión:', errorImpresion.message);
    }

    res.status(200).json({ mensaje: 'Comanda actualizada con éxito.', orden });
  } catch (error) {
    console.error('Error al actualizar pedido:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al actualizar comanda.' });
  }
};

// 4. Generar Cuenta / Cobro (Admin)
exports.checkoutOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { descuento } = req.body;

    const orden = await Order.findOne({ _id: id, status: 'activo' });
    if (!orden) {
      return res.status(404).json({ mensaje: 'El pedido no existe o ya fue cerrado.' });
    }

    const descuentoAplicar = parseInt(descuento) || 0;
    if (![0, 5, 10, 20, 50, 100].includes(descuentoAplicar)) {
      return res.status(400).json({
        mensaje: 'Porcentaje de descuento no válido. Debe ser 0, 5, 10, 20, 50 o 100.'
      });
    }

    const totalOriginal = orden.total;
    const montoDescuento = totalOriginal * (descuentoAplicar / 100);
    const totalFinal = totalOriginal - montoDescuento;

    orden.descuento = descuentoAplicar;
    orden.total = totalFinal;
    orden.status = 'finalizado';
    orden.fecha_finalizacion = Date.now();

    await orden.save();

    let cuerpoTicket = '';
    orden.productos.forEach((p) => {
      cuerpoTicket += `${p.nombre} x${p.cantidad} @ $${p.precio_historico.toFixed(2)} = $${(p.cantidad * p.precio_historico).toFixed(2)}\n`;
    });
    cuerpoTicket += `----------------------------------------\n`;
    cuerpoTicket += `Subtotal original: $${totalOriginal.toFixed(2)}\n`;
    cuerpoTicket += `Descuento aplicado: ${descuentoAplicar}%\n`;
    cuerpoTicket += `Total Final a Pagar: $${totalFinal.toFixed(2)}\n`;

    try {
      await printerService.printTicket(`Ticket de Cuenta - Mesa ${orden.mesa}`, cuerpoTicket);
    } catch (errorImpresion) {
      console.error('La cuenta se cobró pero falló la impresión del ticket:', errorImpresion.message);
    }

    res.status(200).json({ mensaje: 'Cuenta cobrada y comanda finalizada con éxito.', orden });
  } catch (error) {
    console.error('Error al generar cobro:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al cobrar cuenta.' });
  }
};

// 5. Cierre de Caja (Admin)
exports.closeRegister = async (req, res) => {
  try {
    const activos = await Order.countDocuments({ status: 'activo' });
    if (activos > 0) {
      return res.status(400).json({
        mensaje: `Cierre de Caja Rechazado: Hay ${activos} comanda(s) activa(s) en salón. Debe finalizarlas antes de cerrar.`
      });
    }

    const inicioDia = new Date();
    inicioDia.setHours(0, 0, 0, 0);
    const finDia = new Date();
    finDia.setHours(23, 59, 59, 999);

    const ordenesCerradas = await Order.find({
      status: 'finalizado',
      fecha_finalizacion: { $gte: inicioDia, $lte: finDia }
    });

    const pagosDia = await Pago.find({
      fecha: { $gte: inicioDia, $lte: finDia }
    });

    let ventasBrutas = 0;
    ordenesCerradas.forEach((o) => {
      ventasBrutas += o.total;
    });

    let egresosCaja = 0;
    pagosDia.forEach((p) => {
      egresosCaja += p.monto_total;
    });

    res.status(200).json({
      mensaje: 'Cierre de caja validado y calculado con éxito.',
      resumen: {
        totalPedidos: ordenesCerradas.length,
        ventasBrutas,
        egresosCaja,
        gananciaNeta: ventasBrutas - egresosCaja,
        fecha_cierre: new Date()
      }
    });
  } catch (error) {
    console.error('Error al ejecutar cierre de caja:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor en cierre de caja.' });
  }
};

// 6. Historial de la Semana (Admin)
exports.getWeeklyHistory = async (req, res) => {
  try {
    const haceUnaSemana = new Date();
    haceUnaSemana.setDate(haceUnaSemana.getDate() - 6);
    haceUnaSemana.setHours(0, 0, 0, 0);

    const ordenes = await Order.find({
      status: 'finalizado',
      fecha_finalizacion: { $gte: haceUnaSemana }
    }).sort({ fecha_finalizacion: 1 });

    res.status(200).json(ordenes);
  } catch (error) {
    console.error('Error al obtener historial semanal:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al obtener historial semanal.' });
  }
};

// 7. Generar Reportes Físicos en PDF (Admin)
exports.generateReport = async (req, res) => {
  try {
    const { tipo } = req.body;
    if (!['diario', 'semanal', 'mensual'].includes(tipo)) {
      return res.status(400).json({ mensaje: 'El tipo de reporte debe ser diario, semanal o mensual.' });
    }

    const ahora = new Date();
    const fechaInicio = new Date();

    if (tipo === 'diario') {
      fechaInicio.setHours(0, 0, 0, 0);
    } else if (tipo === 'semanal') {
      fechaInicio.setDate(ahora.getDate() - 6);
      fechaInicio.setHours(0, 0, 0, 0);
    } else if (tipo === 'mensual') {
      fechaInicio.setDate(ahora.getDate() - 28);
      fechaInicio.setHours(0, 0, 0, 0);
    }

    const pedidos = await Order.find({
      status: 'finalizado',
      fecha_finalizacion: { $gte: fechaInicio }
    }).sort({ fecha_finalizacion: 1 });

    const pagos = await Pago.find({
      fecha: { $gte: fechaInicio }
    });

    let ventasBrutas = 0;
    pedidos.forEach((p) => {
      ventasBrutas += p.total;
    });

    let totalPagos = 0;
    pagos.forEach((p) => {
      totalPagos += p.monto_total;
    });

    const contexto = await obtenerContextoReporte({ base: 'MXN', destino: 'USD' });

    let pdfPath = '';

    if (tipo === 'diario') {
      pdfPath = await pdfGenerator.generateDailyReport({
        totalPedidos: pedidos.length,
        ventasBrutas,
        totalPagos,
        pedidos,
        pagos,
        fechaInicio,
        contexto
      });
    } else if (tipo === 'semanal') {
      const graficaDiaria = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(ahora.getDate() - i);
        d.setHours(0, 0, 0, 0);
        const nextD = new Date(d);
        nextD.setDate(d.getDate() + 1);

        const pedidosDia = pedidos.filter(
          (p) => p.fecha_finalizacion >= d && p.fecha_finalizacion < nextD
        );
        let ventasDia = 0;
        pedidosDia.forEach((p) => {
          ventasDia += p.total;
        });

        const diasSemana = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        graficaDiaria.push({
          dia: diasSemana[d.getDay()],
          ventas: ventasDia
        });
      }

      pdfPath = await pdfGenerator.generateWeeklyReport({
        totalPedidos: pedidos.length,
        ingresosBrutos: ventasBrutas,
        egresos: totalPagos,
        graficaDiaria,
        fechaInicio,
        contexto
      });
    } else if (tipo === 'mensual') {
      const egresosPorCategoria = {
        'Materia prima': 0,
        'Insumos de cocina': 0,
        bebidas: 0,
        desechable: 0,
        Limpieza: 0
      };

      pagos.forEach((p) => {
        if (egresosPorCategoria[p.categoria_gasto] !== undefined) {
          egresosPorCategoria[p.categoria_gasto] += p.monto_total;
        }
      });

      pdfPath = await pdfGenerator.generateMonthlyReport({
        totalPedidos: pedidos.length,
        ingresosBrutos: ventasBrutas,
        egresos: totalPagos,
        egresosPorCategoria,
        fechaInicio,
        contexto
      });
    }

    const filename = path.basename(pdfPath);
    if (!fs.existsSync(pdfPath) || fs.statSync(pdfPath).size === 0) {
      return res.status(500).json({ mensaje: 'El archivo PDF no se pudo escribir en el servidor.' });
    }

    const urlDescarga = `${req.protocol}://${req.get('host')}/reports/${encodeURIComponent(filename)}`;

    res.status(200).json({
      mensaje: `Reporte ${tipo} generado exitosamente.`,
      ruta: pdfPath,
      filename,
      url: urlDescarga,
      tamano_bytes: fs.statSync(pdfPath).size,
      total_pedidos: pedidos.length,
      total_pagos: pagos.length,
      contexto_operativo: contexto
    });
  } catch (error) {
    console.error('Error al generar reporte PDF:', error);
    res.status(500).json({
      mensaje: `Error interno del servidor al crear archivo PDF de balance financiero: ${error.message}`
    });
  }
};

// 8. Historial de pedidos del vendedor (hoy)
exports.getWaiterTodayHistory = async (req, res) => {
  try {
    const inicioDia = new Date();
    inicioDia.setHours(0, 0, 0, 0);
    const finDia = new Date();
    finDia.setHours(23, 59, 59, 999);

    const vendedorId = String(req.user.uid || req.user.email);
    const vendedorNombre = req.user.nombre || req.user.email;

    const pedidos = await Order.find({
      $or: [{ vendedor_id: vendedorId }, { vendedor_nombre: vendedorNombre }, { mesero: vendedorNombre }],
      fecha_creacion: { $gte: inicioDia, $lte: finDia }
    }).sort({ fecha_creacion: -1 });

    res.status(200).json(pedidos);
  } catch (error) {
    console.error('Error al obtener historial de hoy:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al obtener historial de hoy.' });
  }
};