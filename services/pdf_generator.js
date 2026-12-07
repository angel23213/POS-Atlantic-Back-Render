const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Asegurar que exista la carpeta de reportes
const reportsDir = path.join(__dirname, '../reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

// Paleta y métricas compartidas por los tres reportes
const AZUL = '#0F2C59';
const CYAN = '#00AEC8';
const GRIS = '#6A7B95';
const NEGRO = '#111111';

const MARGEN = 50;
const ANCHO_UTIL = 595.28 - MARGEN * 2; // A4 vertical menos márgenes
const LIMITE_INFERIOR = 841.89 - MARGEN; // Alto A4 menos margen inferior

// Fecha local en formato YYYY-MM-DD (toISOString devolvía la fecha en UTC,
// lo que nombraba mal los reportes generados de noche)
const getFormattedDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatoMoneda = (valor) => {
  const num = Number(valor);
  return `$${(Number.isFinite(num) ? num : 0).toFixed(2)}`;
};

const formatoFechaHora = (fecha) => {
  if (!fecha) return '-';
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return '-';
  return `${getFormattedDate(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Salta de página si no caben `alto` puntos en lo que queda de hoja. */
const asegurarEspacio = (doc, alto) => {
  if (doc.y + alto > LIMITE_INFERIOR) {
    doc.addPage();
  }
};

/**
 * Devuelve el cursor al margen izquierdo.
 * pdfkit recuerda el último `x` usado: tras escribir una columna derecha, el
 * siguiente `doc.text()` sin coordenadas arrancaba indentado y se partía en
 * varias líneas. Todos los bloques de nivel superior llaman a esto primero.
 */
const alMargen = (doc) => {
  doc.x = MARGEN;
};

/** Encabezado común: título, periodo y línea decorativa. */
const dibujarEncabezado = (doc, titulo, subtitulo) => {
  doc.font('Helvetica-Bold').fillColor(AZUL).fontSize(20)
     .text(titulo, { align: 'center' });

  doc.font('Helvetica').fillColor(GRIS).fontSize(10)
     .text(subtitulo, { align: 'center' })
     .text(`Generado el ${new Date().toLocaleString('es-MX')}`, { align: 'center' });

  doc.moveDown(1);
  doc.strokeColor(CYAN).lineWidth(2)
     .moveTo(MARGEN, doc.y).lineTo(MARGEN + ANCHO_UTIL, doc.y).stroke();
  doc.moveDown(1.5);
};

/** Título de sección subrayado. */
const dibujarSeccion = (doc, texto) => {
  asegurarEspacio(doc, 60);
  alMargen(doc);
  doc.font('Helvetica-Bold').fillColor(NEGRO).fontSize(13)
     .text(texto, MARGEN, doc.y, { width: ANCHO_UTIL, underline: true });
  doc.moveDown(0.8);
  alMargen(doc);
};

/** Bloque de resumen: etiqueta a la izquierda, importe a la derecha. */
const dibujarResumen = (doc, filas) => {
  doc.fontSize(11);
  filas.forEach(([etiqueta, valor]) => {
    asegurarEspacio(doc, 20);
    const y = doc.y;
    doc.font('Helvetica').fillColor(GRIS)
       .text(etiqueta, MARGEN, y, { width: ANCHO_UTIL * 0.6 });
    doc.font('Helvetica-Bold').fillColor(NEGRO)
       .text(valor, MARGEN + ANCHO_UTIL * 0.6, y, { width: ANCHO_UTIL * 0.4, align: 'right' });
    doc.moveDown(0.4);
    alMargen(doc);
  });
};

/** Resalta la ganancia neta en verde o rojo. */
const dibujarGananciaNeta = (doc, etiqueta, monto) => {
  doc.moveDown(0.6);
  asegurarEspacio(doc, 30);
  alMargen(doc);
  doc.font('Helvetica-Bold').fontSize(14)
     .fillColor(monto >= 0 ? '#15803D' : '#B91C1C')
     .text(`${etiqueta}: ${formatoMoneda(monto)}`, MARGEN, doc.y, { width: ANCHO_UTIL });
  doc.fillColor(NEGRO);
  alMargen(doc);
};

/** Muestra clima y tipo de cambio en una franja compacta bajo el encabezado. */
const dibujarContextoOperativo = (doc, contexto) => {
  if (!contexto) return;

  asegurarEspacio(doc, 28);
  alMargen(doc);

  const texto =
    contexto.lineaResumen ||
    [
      contexto.clima?.disponible
        ? `Clima: ${contexto.clima.condicion} (${contexto.clima.temperatura_c}°C, lluvia ${contexto.clima.lluvia_mm} mm)`
        : 'Clima no disponible',
      contexto.divisas?.disponible
        ? `Tipo de cambio (${contexto.divisas.base}->${contexto.divisas.destino}): ${contexto.divisas.tasa}`
        : 'Tipo de cambio no disponible'
    ].join(' | ');

  doc.font('Helvetica-Oblique').fontSize(9).fillColor(GRIS)
     .text(texto, MARGEN, doc.y, { width: ANCHO_UTIL, align: 'center' });
  doc.fillColor(NEGRO);
  doc.moveDown(1);
  alMargen(doc);
};

/**
 * Tabla simple con anchos proporcionales y salto de página automático.
 * @param {string[]} encabezados
 * @param {number[]} anchos Fracciones que deben sumar 1
 * @param {string[][]} filas
 * @param {string} vacio Texto a mostrar cuando no hay filas
 */
const dibujarTabla = (doc, encabezados, anchos, filas, vacio) => {
  const columnas = anchos.map(f => f * ANCHO_UTIL);

  const pintarEncabezado = () => {
    asegurarEspacio(doc, 40);
    alMargen(doc);
    const y = doc.y;
    doc.font('Helvetica-Bold').fontSize(9).fillColor(AZUL);
    let x = MARGEN;
    encabezados.forEach((h, i) => {
      doc.text(h, x, y, { width: columnas[i], align: i === 0 ? 'left' : 'right' });
      x += columnas[i];
    });
    doc.moveDown(0.4);
    doc.strokeColor('#E2E8F0').lineWidth(1)
       .moveTo(MARGEN, doc.y).lineTo(MARGEN + ANCHO_UTIL, doc.y).stroke();
    doc.moveDown(0.4);
    alMargen(doc);
  };

  pintarEncabezado();

  if (!filas || filas.length === 0) {
    doc.font('Helvetica-Oblique').fontSize(10).fillColor(GRIS)
       .text(vacio, MARGEN, doc.y, { width: ANCHO_UTIL });
    doc.fillColor(NEGRO);
    doc.moveDown(0.5);
    alMargen(doc);
    return;
  }

  doc.font('Helvetica').fontSize(9).fillColor(NEGRO);
  filas.forEach(fila => {
    if (doc.y + 18 > LIMITE_INFERIOR) {
      doc.addPage();
      pintarEncabezado();
      doc.font('Helvetica').fontSize(9).fillColor(NEGRO);
    }
    const y = doc.y;
    let x = MARGEN;
    fila.forEach((celda, i) => {
      doc.text(String(celda), x, y, { width: columnas[i], align: i === 0 ? 'left' : 'right', lineBreak: false });
      x += columnas[i];
    });
    doc.moveDown(0.55);
    alMargen(doc);
  });
  doc.moveDown(0.3);
  alMargen(doc);
};

/** Abre el documento y el stream de salida. */
const iniciarDocumento = (prefijo) => {
  const doc = new PDFDocument({ size: 'A4', margin: MARGEN });
  const filename = `${prefijo}_${getFormattedDate(new Date())}_${Date.now()}.pdf`;
  const outputPath = path.join(reportsDir, filename);
  const stream = fs.createWriteStream(outputPath);
  doc.pipe(stream);
  return { doc, stream, outputPath };
};

/** Cierra el documento y resuelve cuando el archivo terminó de escribirse. */
const cerrarDocumento = (doc, stream, outputPath) => {
  return new Promise((resolve, reject) => {
    stream.on('finish', () => resolve(outputPath));
    stream.on('error', reject);
    doc.on('error', reject);
    doc.end();
  });
};

// ---------------------------------------------------------------------------
// Reporte Diario
// ---------------------------------------------------------------------------
exports.generateDailyReport = async (data) => {
  const { doc, stream, outputPath } = iniciarDocumento('reporte_diario');

  const desde = data.fechaInicio ? getFormattedDate(new Date(data.fechaInicio)) : getFormattedDate(new Date());
  dibujarEncabezado(doc, 'POS-Atlantic · Reporte Financiero Diario', `Jornada del ${desde}`);
  dibujarContextoOperativo(doc, data.contexto);

  const ventasBrutas = Number(data.ventasBrutas) || 0;
  const totalPagos = Number(data.totalPagos) || 0;

  dibujarSeccion(doc, 'Resumen General de la Jornada');
  dibujarResumen(doc, [
    ['Total de pedidos finalizados', String(data.totalPedidos ?? 0)],
    ['Ventas brutas totales', formatoMoneda(ventasBrutas)],
    ['Gastos / pagos a proveedores', formatoMoneda(totalPagos)],
  ]);
  dibujarGananciaNeta(doc, 'Ganancia neta del día', ventasBrutas - totalPagos);

  doc.moveDown(1.5);
  dibujarSeccion(doc, 'Desglose de Pedidos Finalizados');
  dibujarTabla(
    doc,
    ['Mesa', 'Mesero', 'Cerrado', 'Desc.', 'Total'],
    [0.12, 0.32, 0.24, 0.12, 0.20],
    (data.pedidos || []).map(p => [
      `Mesa ${p.mesa}`,
      p.mesero || '-',
      formatoFechaHora(p.fecha_finalizacion),
      `${p.descuento ?? 0}%`,
      formatoMoneda(p.total),
    ]),
    'No hay pedidos finalizados el día de hoy.'
  );

  doc.moveDown(1);
  dibujarSeccion(doc, 'Desglose de Egresos del Día');
  dibujarTabla(
    doc,
    ['Proveedor', 'Categoría de gasto', 'Fecha', 'Monto'],
    [0.32, 0.30, 0.20, 0.18],
    (data.pagos || []).map(p => [
      p.proveedor || '-',
      p.categoria_gasto || '-',
      formatoFechaHora(p.fecha),
      formatoMoneda(p.monto_total),
    ]),
    'No hay pagos o compras registradas el día de hoy.'
  );

  return cerrarDocumento(doc, stream, outputPath);
};

// ---------------------------------------------------------------------------
// Reporte Semanal (con gráfico de barras)
// ---------------------------------------------------------------------------
exports.generateWeeklyReport = async (data) => {
  const { doc, stream, outputPath } = iniciarDocumento('reporte_semanal');

  const desde = data.fechaInicio ? getFormattedDate(new Date(data.fechaInicio)) : '-';
  dibujarEncabezado(doc, 'POS-Atlantic · Reporte Financiero Semanal', `Periodo del ${desde} al ${getFormattedDate(new Date())}`);
  dibujarContextoOperativo(doc, data.contexto);

  const ingresos = Number(data.ingresosBrutos) || 0;
  const egresos = Number(data.egresos) || 0;

  dibujarSeccion(doc, 'Resumen Consolidado de la Semana');
  dibujarResumen(doc, [
    ['Total de pedidos finalizados', String(data.totalPedidos ?? 0)],
    ['Ingresos brutos totales', formatoMoneda(ingresos)],
    ['Egresos / pagos realizados', formatoMoneda(egresos)],
  ]);
  dibujarGananciaNeta(doc, 'Ganancia neta semanal', ingresos - egresos);

  doc.moveDown(1.5);
  dibujarSeccion(doc, 'Rendimiento Diario (Ingresos Brutos)');

  const grafica = Array.isArray(data.graficaDiaria) ? data.graficaDiaria : [];
  const ALTO_MAX_BARRA = 130;
  const ALTO_BLOQUE = ALTO_MAX_BARRA + 60; // barras + etiquetas + holgura

  // Reservar el bloque completo del gráfico antes de dibujar: si no cabía en
  // la hoja, las barras se salían del área imprimible.
  asegurarEspacio(doc, ALTO_BLOQUE);

  if (grafica.length === 0) {
    doc.font('Helvetica-Oblique').fontSize(10).fillColor(GRIS)
       .text('No hay ventas registradas en el periodo.', MARGEN, doc.y, { width: ANCHO_UTIL });
    doc.fillColor(NEGRO);
    alMargen(doc);
  } else {
    const ejeX = MARGEN + 35;             // deja espacio para el eje Y
    const anchoGrafica = ANCHO_UTIL - 45;
    const paso = anchoGrafica / grafica.length;
    const anchoBarra = Math.min(40, paso * 0.6);
    const baseY = doc.y + ALTO_MAX_BARRA + 20; // línea base

    // Ejes
    doc.strokeColor('#9CA3AF').lineWidth(1)
       .moveTo(ejeX - 10, baseY).lineTo(ejeX + anchoGrafica, baseY).stroke();
    doc.moveTo(ejeX - 10, baseY).lineTo(ejeX - 10, baseY - ALTO_MAX_BARRA - 10).stroke();

    const maxVal = Math.max(...grafica.map(i => Number(i.ventas) || 0), 1);

    grafica.forEach((item, index) => {
      const ventas = Number(item.ventas) || 0;
      const x = ejeX + index * paso + (paso - anchoBarra) / 2;
      const altoBarra = (ventas / maxVal) * ALTO_MAX_BARRA;
      const y = baseY - altoBarra;

      if (altoBarra > 0) {
        doc.fillColor(CYAN).rect(x, y, anchoBarra, altoBarra).fill();
      }

      // Monto encima de la barra
      doc.fillColor(NEGRO).font('Helvetica-Bold').fontSize(7)
         .text(`$${ventas.toFixed(0)}`, x - 6, y - 11, { width: anchoBarra + 12, align: 'center' });

      // Día debajo del eje
      doc.fillColor(GRIS).font('Helvetica').fontSize(8)
         .text(item.dia, x - 6, baseY + 6, { width: anchoBarra + 12, align: 'center' });
    });

    // Devolver el cursor debajo del gráfico para lo que siga
    doc.fillColor(NEGRO);
    doc.y = baseY + 30;
    doc.x = MARGEN;
  }

  doc.moveDown(1);
  dibujarSeccion(doc, 'Detalle por Día');
  dibujarTabla(
    doc,
    ['Día', 'Ingresos brutos'],
    [0.5, 0.5],
    grafica.map(item => [item.dia, formatoMoneda(item.ventas)]),
    'Sin datos diarios en el periodo.'
  );

  return cerrarDocumento(doc, stream, outputPath);
};

// ---------------------------------------------------------------------------
// Reporte Mensual
// ---------------------------------------------------------------------------
exports.generateMonthlyReport = async (data) => {
  const { doc, stream, outputPath } = iniciarDocumento('reporte_mensual');

  const desde = data.fechaInicio ? getFormattedDate(new Date(data.fechaInicio)) : '-';
  dibujarEncabezado(doc, 'POS-Atlantic · Balance Financiero Mensual', `Periodo del ${desde} al ${getFormattedDate(new Date())}`);
  dibujarContextoOperativo(doc, data.contexto);

  const ingresos = Number(data.ingresosBrutos) || 0;
  const egresos = Number(data.egresos) || 0;

  dibujarSeccion(doc, 'Análisis Consolidado Mensual');
  dibujarResumen(doc, [
    ['Total de pedidos finalizados', String(data.totalPedidos ?? 0)],
    ['Ingresos brutos totales', formatoMoneda(ingresos)],
    ['Gastos generales / egresos', formatoMoneda(egresos)],
    ['Ticket promedio por pedido', formatoMoneda(data.totalPedidos ? ingresos / data.totalPedidos : 0)],
  ]);
  dibujarGananciaNeta(doc, 'Ganancia neta mensual', ingresos - egresos);

  doc.moveDown(1.5);
  dibujarSeccion(doc, 'Distribución de Egresos por Categoría');

  const categorias = data.egresosPorCategoria || {};
  dibujarTabla(
    doc,
    ['Categoría', '% del egreso', 'Monto'],
    [0.5, 0.25, 0.25],
    Object.keys(categorias).map(cat => {
      const monto = Number(categorias[cat]) || 0;
      const pct = egresos > 0 ? (monto / egresos) * 100 : 0;
      return [cat, `${pct.toFixed(1)}%`, formatoMoneda(monto)];
    }),
    'No se registraron egresos en el periodo.'
  );

  doc.moveDown(1);
  dibujarSeccion(doc, 'Análisis Operativo y de Rentabilidad');
  doc.font('Helvetica').fontSize(10).fillColor('#4B5563')
     .text(
       'Este reporte consolidado proporciona la visibilidad total de la salud financiera del restaurante ' +
       'marisquería. Se recomienda mantener vigilados los egresos de Materia Prima y compararlos con las ' +
       'mermas generadas para optimizar la compra a los proveedores comerciales.',
       MARGEN,
       doc.y,
       { width: ANCHO_UTIL, lineGap: 4, align: 'justify' }
     );

  return cerrarDocumento(doc, stream, outputPath);
};
