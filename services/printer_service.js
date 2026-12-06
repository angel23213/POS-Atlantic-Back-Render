const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const ESTADO_PATH = path.join(__dirname, '../printer_state.json');
const esWindows = process.platform === 'win32';

const nombreImpresora = () => {
  if (process.env.PRINTER_NAME) return process.env.PRINTER_NAME;
  const ruta = process.env.PRINTER_DEVICE_PATH || '';
  const partes = ruta.split(/[\\/]/).filter(Boolean);
  return partes.length ? partes[partes.length - 1] : '';
};

const leerEstado = () => {
  try {
    if (fs.existsSync(ESTADO_PATH)) {
      return JSON.parse(fs.readFileSync(ESTADO_PATH, 'utf8'));
    }
  } catch (error) {
    console.error(
      'No se pudo leer el estado de impresión, se usa el valor por omisión:',
      error.message
    );
  }
  return { impresionHabilitada: process.env.IMPRESION_HABILITADA !== 'false' };
};

const guardarEstado = (estado) => {
  try {
    fs.writeFileSync(ESTADO_PATH, JSON.stringify(estado, null, 2), 'utf8');
  } catch (error) {
    console.error('No se pudo guardar el estado de impresión:', error.message);
  }
};

exports.impresionHabilitada = () => leerEstado().impresionHabilitada === true;

exports.setImpresionHabilitada = (habilitada) => {
  const estado = leerEstado();
  estado.impresionHabilitada = habilitada === true;
  guardarEstado(estado);
  console.log(
    `Impresión de tickets ${estado.impresionHabilitada ? 'HABILITADA' : 'DESHABILITADA'}.`
  );
  return estado.impresionHabilitada;
};

const TIMEOUT_POWERSHELL_MS = 7000;
const TIMEOUT_IMPRESION_MS = 15000;

const powershell = async (comando) => {
  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', comando],
      { windowsHide: true, timeout: TIMEOUT_POWERSHELL_MS }
    );
    return stdout.trim();
  } catch (error) {
    if (error.killed) {
      throw new Error(
        `La consulta a la impresora tardó más de ${TIMEOUT_POWERSHELL_MS / 1000}s. ` +
          'Verifica que esté encendida y conectada.'
      );
    }
    throw error;
  }
};

exports.estadoCola = async () => {
  const impresora = nombreImpresora();

  if (!esWindows) {
    return {
      disponible: false,
      motivo: 'La gestión de cola solo está implementada para Windows.',
      impresora
    };
  }
  if (!impresora) {
    return {
      disponible: false,
      motivo: 'No hay impresora configurada (define PRINTER_NAME en el .env).',
      impresora
    };
  }

  try {
    const salida = await powershell(
      `$ErrorActionPreference='SilentlyContinue';` +
        `$p = Get-Printer | Where-Object { $_.Name -like '${impresora}*' };` +
        `$j = $p | ForEach-Object { Get-PrintJob -PrinterName $_.Name };` +
        `@{ total = @($j).Count; impresoras = @($p.Name) } | ConvertTo-Json -Compress`
    );
    const data = JSON.parse(salida || '{}');
    const impresoras = data.impresoras
      ? Array.isArray(data.impresoras)
        ? data.impresoras
        : [data.impresoras]
      : [];
    return {
      disponible: true,
      impresora,
      impresoras,
      pendientes: Number(data.total) || 0
    };
  } catch (error) {
    return {
      disponible: false,
      motivo: `No se pudo consultar la cola: ${error.message}`,
      impresora
    };
  }
};

exports.cancelarCola = async () => {
  const impresora = nombreImpresora();

  if (!esWindows) {
    return {
      exito: false,
      mensaje: 'La cancelación de cola solo está implementada para Windows.'
    };
  }
  if (!impresora) {
    return {
      exito: false,
      mensaje: 'No hay impresora configurada (define PRINTER_NAME en el .env).'
    };
  }

  try {
    const salida = await powershell(
      `$ErrorActionPreference='SilentlyContinue';` +
        `$p = Get-Printer | Where-Object { $_.Name -like '${impresora}*' };` +
        `$j = $p | ForEach-Object { Get-PrintJob -PrinterName $_.Name };` +
        `$n = @($j).Count;` +
        `$j | Remove-PrintJob;` +
        `@{ cancelados = $n } | ConvertTo-Json -Compress`
    );
    const data = JSON.parse(salida || '{}');
    const cancelados = Number(data.cancelados) || 0;
    console.log(
      `Cola de impresión purgada: ${cancelados} ticket(s) cancelado(s).`
    );
    return {
      exito: true,
      cancelados,
      mensaje:
        cancelados > 0
          ? `Se cancelaron ${cancelados} ticket(s) pendientes.`
          : 'La cola ya estaba vacía, no había tickets pendientes.'
    };
  } catch (error) {
    return {
      exito: false,
      mensaje: `No se pudo cancelar la cola: ${error.message}`
    };
  }
};

const copiarADispositivoWindows = async (ticket, rutaDispositivo) => {
  const archivoTmp = path.join(
    os.tmpdir(),
    `ticket_${Date.now()}_${Math.random().toString(36).slice(2)}.txt`
  );
  fs.writeFileSync(archivoTmp, ticket, 'utf8');

  try {
    await execFileAsync(
      'cmd.exe',
      ['/c', `copy /b /y "${archivoTmp}" "${rutaDispositivo}"`],
      { windowsHide: true, timeout: TIMEOUT_IMPRESION_MS }
    );
    return rutaDispositivo;
  } finally {
    try {
      fs.unlinkSync(archivoTmp);
    } catch (_) {}
  }
};

const ESC_ALIGN_CENTER = '\x1B\x61\x01';
const ESC_ALIGN_LEFT = '\x1B\x61\x00';
const ESC_DOUBLE_SIZE = '\x1D\x21\x11';
const ESC_NORMAL_SIZE = '\x1D\x21\x00';

const generarEncabezado = () => {
  return (
    `${ESC_ALIGN_CENTER}${ESC_DOUBLE_SIZE}Marisqueria\nAtlantic${ESC_NORMAL_SIZE}\n` +
    `Av. Felipe Angeles SN Col. Ampli\nacion Plaza vieja\n${ESC_ALIGN_LEFT}\n`
  );
};

exports.printTicket = async (textTitle, textContent, opciones = {}) => {
  const printerPath =
    process.env.PRINTER_DEVICE_PATH || (esWindows ? '' : '/dev/usb/lp0');
  const timestamp = new Date().toLocaleString();

  let ticket = generarEncabezado();
  ticket += `Ticket: ${textTitle}\n`;
  ticket += `Fecha: ${timestamp}\n\n`;
  ticket += `${textContent}\n`;

  if (opciones.esCuenta) {
    ticket += `\n${ESC_ALIGN_CENTER}¡Gracias por su preferencia!${ESC_ALIGN_LEFT}\n`;
  }

  ticket += `\n\n\n\n\n`;

  const mockPrinterFile = path.join(__dirname, '../mock_printer.txt');
  const guardarSimulado = (motivo) => {
    try {
      fs.appendFileSync(mockPrinterFile, ticket, 'utf8');
    } catch (error) {
      console.error('No se pudo escribir el ticket simulado:', error.message);
    }
    console.log(
      `Ticket "${textTitle}" NO impreso — ${motivo}. Registrado en ${mockPrinterFile}`
    );
    return {
      exito: true,
      impreso: false,
      mensaje: `${motivo}. El ticket se guardó en el archivo de simulación.`,
      ruta: mockPrinterFile
    };
  };

  if (!exports.impresionHabilitada()) {
    return guardarSimulado('Impresión deshabilitada');
  }

  if (esWindows) {
    if (!printerPath) {
      return guardarSimulado(
        'No hay PRINTER_DEVICE_PATH configurado para imprimir en Windows'
      );
    }

    try {
      fs.writeFileSync(printerPath, ticket, 'utf8');
      console.log(
        `Ticket "${textTitle}" enviado a la impresora en: ${printerPath}`
      );
      return {
        exito: true,
        impreso: true,
        mensaje: `Ticket enviado a la impresora (${printerPath}).`
      };
    } catch (error) {
      console.error(
        `No se pudo escribir en ${printerPath}: ${error.message}. Se reintenta con copy...`
      );
    }

    try {
      await copiarADispositivoWindows(ticket, printerPath);
      console.log(
        `Ticket "${textTitle}" enviado a la impresora (copy) en: ${printerPath}`
      );
      return {
        exito: true,
        impreso: true,
        mensaje: `Ticket enviado a la impresora (${printerPath}).`
      };
    } catch (error) {
      const detalle = (error.message || '').split('\n')[0];
      return guardarSimulado(
        `No se pudo imprimir en ${printerPath} (${detalle})`
      );
    }
  }

  try {
    if (printerPath && fs.existsSync(printerPath)) {
      fs.writeFileSync(printerPath, ticket, 'utf8');
      console.log(
        `Ticket "${textTitle}" enviado exitosamente a la impresora en: ${printerPath}`
      );
      return {
        exito: true,
        impreso: true,
        mensaje: 'Ticket enviado a la impresora física.'
      };
    }
    return guardarSimulado(
      `Impresora física no detectada en ${printerPath || '(sin configurar)'}`
    );
  } catch (error) {
    console.error(
      'Error al enviar señal a la impresora de tickets:',
      error.message
    );
    return guardarSimulado(`Error al imprimir: ${error.message}`);
  }
};