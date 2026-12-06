const FASTAPI_BASE_URL = (
  process.env.FASTAPI_URL ||
  process.env.PRODUCTOS_API_URL ||
  'https://pos-atlantic-back-production.up.railway.app'
).replace(/\/+$/, '');

const TIMEOUT_MS = Number(process.env.FASTAPI_TIMEOUT_MS || 8000);

const fetchConTimeout = async (url, options = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });

    const texto = await response.text();
    let data = null;
    try {
      data = texto ? JSON.parse(texto) : null;
    } catch (_) {
      data = texto;
    }

    return { ok: response.ok, status: response.status, data };
  } finally {
    clearTimeout(timer);
  }
};

const obtenerCatalogoProductos = async ({ soloActivos = true, buscar = '' } = {}) => {
  const params = new URLSearchParams();
  params.set('solo_activos', String(soloActivos));
  if (buscar && String(buscar).trim()) {
    params.set('buscar', String(buscar).trim());
  }

  const url = `${FASTAPI_BASE_URL}/productos?${params.toString()}`;
  const res = await fetchConTimeout(url, {
    method: 'GET',
    headers: { Accept: 'application/json' }
  });

  if (!res.ok) {
    const detalle =
      res.data?.detail || res.data?.mensaje || `Error ${res.status} al consultar /productos en FastAPI`;
    const err = new Error(detalle);
    err.status = res.status;
    throw err;
  }

  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.productos)) return res.data.productos;
  if (Array.isArray(res.data?.items)) return res.data.items;
  return [];
};

const descontarInventarioRemoto = async ({
  productoId,
  cantidad,
  rol,
  referenciaOperacion
}) => {
  const url = `${FASTAPI_BASE_URL}/inventario/descontar`;
  const payload = {
    producto_id: Number(productoId),
    cantidad: Number(cantidad),
    rol: rol === 'administrador' ? 'administrador' : 'vendedor',
    referencia_operacion: String(referenciaOperacion || 'venta')
  };

  const res = await fetchConTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const detalle =
      res.data?.detail ||
      res.data?.mensaje ||
      `No se pudo descontar inventario del producto ${productoId} (${res.status})`;
    const err = new Error(detalle);
    err.status = res.status >= 400 && res.status < 500 ? res.status : 400;
    throw err;
  }

  return res.data;
};

const revertirInventarioRemoto = async ({
  productoId,
  cantidad,
  rol,
  referenciaOperacion
}) => {
  const url = `${FASTAPI_BASE_URL}/inventario/revertir`;
  const payload = {
    producto_id: Number(productoId),
    cantidad: Number(cantidad),
    rol: rol === 'administrador' ? 'administrador' : 'vendedor',
    referencia_operacion: String(referenciaOperacion || 'reversion_venta')
  };

  const res = await fetchConTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const detalle =
      res.data?.detail ||
      res.data?.mensaje ||
      `Error ${res.status} al revertir inventario del producto ${productoId}`;
    const err = new Error(detalle);
    err.status = res.status;
    throw err;
  }

  return res.data;
};

module.exports = {
  obtenerCatalogoProductos,
  descontarInventarioRemoto,
  revertirInventarioRemoto
};