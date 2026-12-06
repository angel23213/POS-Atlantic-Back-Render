This file is a merged representation of the entire codebase, combined into a single document by Repomix.
The content has been processed where content has been compressed (code blocks are separated by ⋮---- delimiter).

# File Summary

## Purpose
This file contains a packed representation of the entire repository's contents.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Content has been compressed - code blocks are separated by ⋮---- delimiter
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
config/
  db.js
  firebase.js
constants/
  categoriasInsumo.js
  mesa.js
  roles.js
controllers/
  impresionController.js
  inventarioController.js
  orderController.js
  pagoController.js
  productController.js
  proveedorController.js
  userController.js
middleware/
  auth.js
  upload.js
models/
  Insumo.js
  Order.js
  Pago.js
  Product.js
  Proveedor.js
  User.js
reports/
  reporte_diario_2026-08-09_1786256940315.pdf
  reporte_diario_2026-08-09_1786256981506.pdf
  reporte_diario_2026-08-09_1786260884221.pdf
  reporte_diario_2026-08-09_1786260940447.pdf
  reporte_diario_2026-08-10_1786386792423.pdf
  reporte_diario_2026-08-11_1786509376674.pdf
  reporte_diario_2026-08-12_1786559298874.pdf
  reporte_mensual_2026-08-09_1786260884347.pdf
  reporte_mensual_2026-08-09_1786260940607.pdf
  reporte_mensual_2026-08-11_1786509377242.pdf
  reporte_semanal_2026-08-09_1786260884319.pdf
  reporte_semanal_2026-08-09_1786260940575.pdf
  reporte_semanal_2026-08-11_1786508726387.pdf
  reporte_semanal_2026-08-11_1786509377080.pdf
routes/
  impresionRoutes.js
  inventarioRoutes.js
  orderRoutes.js
  pagoRoutes.js
  productRoutes.js
  proveedorRoutes.js
  userRoutes.js
scripts/
  create-admin.js
services/
  pdf_generator.js
  printer_service.js
swagger/
  swagger.json
Uploads/
  prod-1786257251024-13394895.jpeg
  prod-1786406244768-372332943.jpg
  prod-1786406250171-634666629.jpg
  prod-1786406267743-564996890.jpg
  prod-1786406386645-775036687.jpg
  prod-1786408396850-833676997.png
  prod-1786408396982-62913418.png
  prod-1786408397022-773545624.png
  prod-1786408397055-718593762.png
  prod-1786408397083-267448450.png
  prod-1786408397117-429169729.png
  prod-1786408397145-913931340.png
  prod-1786408397175-779269488.png
  prod-1786408397200-206569446.png
  prod-1786408397225-713140639.png
  prod-1786408397260-832738083.png
  prod-1786408397282-48899106.png
  prod-1786408397307-223294243.png
  prod-1786408397330-882519463.png
  prod-1786408397371-589471019.png
  prod-1786408397410-927421046.png
  prod-1786408397438-78076173.png
  prod-1786408397466-574302128.png
  prod-1786408397488-754724891.png
  prod-1786508425937-882892994.jpg
  prod-1786508432815-273125228.jpg
  prod-1786508451394-54198344.jpg
  prod-1786508510716-305446866.jpg
  prod-1786559795996-644494208.jpg
.gitignore
app.js
mock_printer.txt
package.json
printer_state.json
server.js
```

# Files

## File: config/db.js
```javascript
const connectDB = async () =>
```

## File: config/firebase.js
```javascript

```

## File: constants/categoriasInsumo.js
```javascript
// Categorías de clasificación física del almacén (Insumo.categoria).
// Distintas de Pago.categoria_gasto (que clasifica el GASTO contable, no el
// tipo de producto): un mismo pago de "Materia prima" puede incluir tanto
// Marisco como Verduras, así que necesitan taxonomías independientes.
```

## File: constants/mesa.js
```javascript
// Ni el restaurante más grande necesita más mesas que esto; un número mayor
// solo puede ser un error de captura del mesero. Usado tanto en la
// validación del controlador como en el esquema (defensa en profundidad).
```

## File: constants/roles.js
```javascript
// Cuenta dueña del sistema. Es la ÚNICA que puede dar de alta empleados y
// asignar el rol de administrador; el resto de administradores puede operar
// el POS pero no crear cuentas nuevas ni repartir privilegios.
//
// El middleware de autenticación ya trata este correo como administrador
// aunque su documento en MongoDB diga otra cosa (ver middleware/auth.js).
⋮----
const esSuperAdmin = (usuario) =>
```

## File: controllers/impresionController.js
```javascript
// Estado del módulo de impresión: interruptor + tickets pendientes en cola
exports.getEstado = async (req, res) =>
⋮----
// Encender / apagar la impresión de tickets (Admin)
exports.setHabilitada = async (req, res) =>
⋮----
// Cancelar todos los tickets pendientes en la cola de Windows (Admin)
exports.cancelarCola = async (req, res) =>
```

## File: controllers/inventarioController.js
```javascript
// Obtener existencias del almacén (Admin)
exports.getInsumos = async (req, res) =>
⋮----
// Ajuste manual de stock (Mermas / Ajuste Físico) (Admin)
exports.adjustStock = async (req, res) =>
⋮----
// Validación T-10: Justificación obligatoria de mínimo 10 caracteres
```

## File: controllers/orderController.js
```javascript
/**
 * Valida una lista de platillos solicitados SIN tocar el inventario todavía.
 * Devuelve { error } con el mensaje y código HTTP si algo falla, o { items }
 * con los renglones ya resueltos (nombre, precio histórico, texto de comanda).
 *
 * Se valida todo por adelantado para no descontar stock de los primeros
 * platillos y luego abortar el pedido en el tercero: eso dejaba inventario
 * "fantasma" descontado de productos que nunca se vendieron.
 */
const validarPlatillos = async (productos, { esAdicional = false } = {}) =>
⋮----
// Acumular por producto: el mismo platillo puede venir en varios renglones
⋮----
// Instantánea del precio y costo de elaboración (RN-12 / F-08)
⋮----
// Incremento dinámico de precio por tamaño para Mojarras
⋮----
// Separación de Comandas para Impresión (F-02 / RN-07)
⋮----
/**
 * Descuenta el inventario de forma atómica (condicionada a que siga habiendo
 * stock). Si alguno falla, revierte los descuentos ya aplicados para no dejar
 * el inventario inconsistente.
 */
const descontarInventario = async (items) =>
⋮----
// Revertir lo ya descontado (otro mesero se adelantó con el último platillo)
⋮----
// 1. Crear Pedido (Mesero / Admin)
exports.createOrder = async (req, res) =>
⋮----
// El celular envía la mesa como número, pero Swagger/otros clientes la
// pueden mandar como texto: se normaliza antes de validar.
⋮----
// Límite de 80: ni el restaurante más grande maneja más mesas que eso,
// así que un número mayor solo puede ser un error de captura del mesero.
⋮----
// No se permite abrir una segunda comanda en una mesa que ya tiene una
// activa: para eso está "Agregar Platillos" sobre el pedido existente.
⋮----
// Fase 1: validar TODO antes de mover inventario
⋮----
// Fase 2: descontar stock de forma atómica (con reversión si algo falla)
⋮----
// Fase 3: guardar Pedido en base de datos
⋮----
// Devolver el stock si el pedido no llegó a persistirse
⋮----
// Dos meseros mandaron la misma mesa en el mismo instante: el chequeo
// de arriba no alcanzó a detectarlo, pero el índice único sí.
⋮----
// Simular o Enviar señales a la Impresora Genérica (F-02 / RN-07).
// Un fallo de impresora NO debe tumbar un pedido que ya está guardado.
⋮----
// 2. Obtener Pedidos Activos (Admin / Mesero)
exports.getActiveOrders = async (req, res) =>
⋮----
// 3. Modificar Comanda Activa (Admin / Mesero)
exports.updateOrder = async (req, res) =>
⋮----
const { productosNuevos, imprimir } = req.body; // Array de nuevos platillos agregados a la mesa
⋮----
// Fase 1: validar TODO antes de mover inventario
⋮----
// Fase 2: descontar stock de forma atómica (con reversión si algo falla)
⋮----
// Fase 3: agregar los renglones a la comanda existente
⋮----
// Imprimir comanda adicional si no se deshabilitó explícitamente
⋮----
// 4. Generar Cuenta / Cobro (Admin)
exports.checkoutOrder = async (req, res) =>
⋮----
const { descuento } = req.body; // e.g. 0, 5, 10, 20, 50, 100
⋮----
// Calcular total aplicando descuento
⋮----
// Imprimir ticket físico de cobro para el cliente.
// Un fallo de impresora NO debe tumbar un cobro que ya quedó registrado.
⋮----
// 5. Cierre de Caja (Admin)
exports.closeRegister = async (req, res) =>
⋮----
// RN-04 / F-04: Verificar que no haya pedidos con estatus 'activo'
⋮----
// Recopilar totales de ventas finalizadas de hoy
⋮----
// 6. Historial de la Semana (Admin)
exports.getWeeklyHistory = async (req, res) =>
⋮----
// 7. Generar Reportes Físicos en PDF (Admin)
exports.generateReport = async (req, res) =>
⋮----
const { tipo } = req.body; // 'diario', 'semanal', 'mensual'
⋮----
// Buscar pedidos y pagos en el rango
⋮----
// Agrupar ventas por día para el gráfico del PDF
⋮----
// Nombre de día abreviado
⋮----
// Agrupar egresos por categoría
⋮----
// Comprobar que el archivo realmente quedó escrito en disco antes de
// reportar éxito: si pdfkit falla, el cliente debe enterarse.
⋮----
// URL absoluta para poder abrir/descargar el PDF desde el celular
⋮----
// 8. Historial de pedidos del mesero (hoy)
exports.getWaiterTodayHistory = async (req, res) =>
```

## File: controllers/pagoController.js
```javascript
// Registrar un pago (Admin)
exports.createPago = async (req, res) =>
⋮----
// Validación T-07: Consistencia de montos e insumos
⋮----
// Autocalcular subtotal
⋮----
// Validar coincidencia de monto total y suma de subtotales
⋮----
// Crear el Pago
⋮----
// F-05: Sincronización Automática con el Inventario
⋮----
// Buscar el insumo en el almacén por nombre comercial (búsqueda insensible a mayúsculas)
⋮----
// Costo unitario promedio ponderado
⋮----
// Se actualiza también la categoría por si esta compra la corrige
// (el admin se equivocó la primera vez al capturarla).
⋮----
// Si el insumo no existe en almacén, lo damos de alta automáticamente
⋮----
categoria: item.categoria, // Categoría física de almacén (Marisco, Cerveza, etc.)
⋮----
stock_minimo: 5, // Valor por defecto de seguridad reorden
⋮----
// Obtener pagos del día en curso (Admin)
exports.getPagosDelDia = async (req, res) =>
```

## File: controllers/productController.js
```javascript
// Alta de producto (Admin)
exports.createProduct = async (req, res) =>
⋮----
// Validar campos requeridos
⋮----
// 🟢 Esta ruta usa multipart/form-data (por la imagen), así que Multer
// entrega costo_elaboracion/precio/inventario como STRINGS en req.body.
// Antes se comparaban tal cual con `>`, lo que hacía una comparación
// LEXICOGRÁFICA en vez de numérica: "80" > "165" da `true` porque '8' > '1'
// como caracteres, así que un alta legítima (costo 80, precio 165) se
// rechazaba, y un alta inválida (costo 200, precio 90) podía colarse.
// Hay que convertir a Number ANTES de cualquier comparación.
⋮----
// Validar valores numéricos
⋮----
// Consulta general (Todos los usuarios autenticados)
exports.getProducts = async (req, res) =>
⋮----
query.categoria = new RegExp(categoria, 'i'); // Búsqueda insensible a mayúsculas
⋮----
// Consulta individual (Todos los usuarios autenticados)
exports.getProductById = async (req, res) =>
⋮----
// Modificación de producto (Admin)
exports.updateProduct = async (req, res) =>
⋮----
// Se necesita el producto actual para dos cosas: devolver 404 temprano y
// (más abajo) completar con su valor persistido el campo que no venga en
// este request, para poder validar costo vs. precio correctamente.
⋮----
// Convertimos a número si están definidos (FormData envía todo como String)
⋮----
// Validar valores numéricos si se envían
⋮----
// 🟢 Antes solo se comparaba costo vs. precio cuando AMBOS venían en el
// mismo request; editar solo el precio (o solo el costo) se saltaba la
// validación por completo y podía dejar precio < costo guardado en la
// base de datos. Se completa el campo ausente con el valor ya persistido.
⋮----
// Construir dinámicamente el objeto con los campos a actualizar
⋮----
// 🟢 Si se adjunta una nueva imagen mediante Multer
⋮----
// Baja lógica (Admin)
exports.deleteProduct = async (req, res) =>
⋮----
// Operación de Venta: Descuenta stock (Meseros y Administradores)
exports.sellProduct = async (req, res) =>
⋮----
// Buscamos primero para comprobar el inventario actual
⋮----
// Decremento atómico del stock
⋮----
// Por si acaso cambia entre la validación y el update (condición de carrera)
```

## File: controllers/proveedorController.js
```javascript
// Crear proveedor (Admin)
exports.createProveedor = async (req, res) =>
⋮----
// Validar teléfono de 10 dígitos (T-06)
⋮----
// Obtener todos los proveedores (Admin)
exports.getProveedores = async (req, res) =>
⋮----
// Modificar proveedor (Admin)
exports.updateProveedor = async (req, res) =>
⋮----
// Baja lógica de proveedor (Admin)
exports.deleteProveedor = async (req, res) =>
⋮----
// F-07: Impedir la eliminación si el proveedor tiene compras asociadas (la validación real de integridad se puede delegar en el flujo o verificar de forma simple contra los pagos registrados)
```

## File: controllers/userController.js
```javascript
// Sincronizar usuario (crear si no existe en MongoDB)
exports.syncUser = async (req, res) =>
⋮----
// req.user proviene del middleware de autenticación que valida el Token de Firebase
⋮----
// 🟢 Si el usuario ya existe pero sus claims en Firebase cambian (ej. por el script), actualizamos su rol
⋮----
// Obtener todos los usuarios (Solo Admin)
exports.getAllUsers = async (req, res) =>
⋮----
// Saber si el usuario autenticado puede dar de alta empleados.
// Lo usa la app para mostrar u ocultar el botón de "Nuevo Empleado".
exports.getPermisos = async (req, res) =>
⋮----
// Alta de empleado (SOLO la cuenta dueña: mariscosatla@gmail.com)
//
// Crea la cuenta en Firebase Auth (para que pueda iniciar sesión), le pone el
// claim del rol y la registra en MongoDB. Las tres cosas deben quedar
// consistentes: si MongoDB falla, se borra el usuario de Firebase para no
// dejar una cuenta huérfana que pueda entrar sin perfil.
exports.createEmployee = async (req, res) =>
⋮----
// Firebase exige mínimo 6 caracteres; se valida aquí para dar un mensaje claro
⋮----
// Evitar duplicados antes de tocar Firebase. Va primero que el chequeo de
// modo mock para que el mensaje sea el útil ("ya existe") en vez del
// genérico de configuración.
⋮----
// 1. Crear la cuenta en Firebase Auth
⋮----
// 2. Guardar el rol como claim para que viaje dentro del token de sesión
⋮----
// 3. Registrar el perfil en MongoDB
⋮----
// Revertir el alta en Firebase para no dejar una cuenta sin perfil
```

## File: middleware/auth.js
```javascript
const authMiddleware = async (req, res, next) =>
⋮----
// Si el token es 'admin-token', simulamos el administrador maestro
⋮----
// Modo producción con Firebase Admin SDK
⋮----
// Consultar rol real de la base de datos de MongoDB Atlas
⋮----
// Middleware para restringir acceso por roles
const authorizeRoles = (...roles) =>
```

## File: middleware/upload.js
```javascript
// Ruta absoluta a backend/uploads. Antes era la ruta relativa 'uploads/', que
// depende del directorio desde donde se lance node y falla si la carpeta no
// existe (o si el sistema de archivos distingue mayúsculas, como en Debian).
⋮----
// Configuración de almacenamiento en disco local
⋮----
destination: (req, file, cb) =>
⋮----
cb(null, uploadsDir); // Se guardarán en la carpeta backend/uploads
⋮----
filename: (req, file, cb) =>
⋮----
// Genera un nombre único con la fecha y hora para evitar sobreescribir imágenes
⋮----
// Filtrar para que solo acepte imágenes
const fileFilter = (req, file, cb) =>
⋮----
limits: { fileSize: 5 * 1024 * 1024 } // Límite de 5 MB
```

## File: models/Insumo.js
```javascript
// Categoría física del almacén (Marisco, Cerveza, Verduras...), no la
// categoría contable del gasto (ver Pago.categoria_gasto).
```

## File: models/Order.js
```javascript
precio_historico: { type: Number, required: true, min: 0 }, // Snapshot of price at purchase time (RN-12 / F-08)
costo_historico: { type: Number, required: true, min: 0 },  // Snapshot of cost at purchase time (RN-12 / F-08)
preparacion: { type: String, default: '' },                 // prep type, e.g. 'término medio'
notas: { type: String, default: '' }                         // waiter instructions
⋮----
mesero: { type: String, required: true }, // Nombre/email del mesero
⋮----
// Respaldo a nivel de base de datos contra la condición de carrera de dos
// meseros abriendo la misma mesa al mismo tiempo: el chequeo en el
// controlador es la validación "amigable", este índice es la garantía dura.
// Solo aplica mientras status:'activo', así que muchas mesas 'finalizado'
// con el mismo número de mesa siguen siendo válidas (el historial normal).
```

## File: models/Pago.js
```javascript
// Categoría física del insumo en almacén (Marisco, Cerveza, etc.), no la
// categoría contable del gasto general del pago (categoria_gasto).
⋮----
proveedor: { type: String, required: true, trim: true }, // Nombre o referencia del proveedor
⋮----
insumos: [InsumoDetalleSchema], // Opcional, lista de insumos comprados
```

## File: models/Product.js
```javascript

```

## File: models/Proveedor.js
```javascript
dias_entrega: [{ type: String, trim: true }], // ej. ['Lunes', 'Miércoles']
```

## File: models/User.js
```javascript
_id: { type: String, required: true }, // Firebase UID como identificador único
```

## File: routes/impresionRoutes.js
```javascript
// Todas las rutas requieren sesión
⋮----
// Consultar estado (interruptor + tickets pendientes). Cualquier empleado
// autenticado puede verlo para saber si sus comandas se están imprimiendo.
⋮----
// Operaciones restringidas al Administrador
```

## File: routes/inventarioRoutes.js
```javascript
// Todas las rutas de inventario requieren inicio de sesión
⋮----
// Rutas de administración de almacén
```

## File: routes/orderRoutes.js
```javascript
// Todas las rutas requieren sesión
⋮----
// Rutas accesibles por meseros y administradores
router.post('/', orderController.createOrder); // Crear pedido
router.get('/activos', orderController.getActiveOrders); // Consultar mesas activas
router.put('/:id', orderController.updateOrder); // Modificar comanda
router.get('/mis-pedidos-hoy', orderController.getWaiterTodayHistory); // Historial de comanda del mesero de hoy
⋮----
// Rutas restringidas únicamente para Administrador
router.post('/:id/cobrar', authorizeRoles('administrador'), orderController.checkoutOrder); // Cobrar cuenta con descuento
router.post('/cierre-caja', authorizeRoles('administrador'), orderController.closeRegister); // Ejecutar corte de caja
router.get('/semana', authorizeRoles('administrador'), orderController.getWeeklyHistory); // Historial semanal
router.post('/reporte-pdf', authorizeRoles('administrador'), orderController.generateReport); // Generar reporte físico PDF
```

## File: routes/pagoRoutes.js
```javascript
// Todas las rutas de pagos requieren inicio de sesión
⋮----
// Rutas protegidas para Administrador
```

## File: routes/productRoutes.js
```javascript
// Todas las rutas de productos requieren autenticación previa
⋮----
// Rutas restringidas únicamente para administradores
⋮----
// Rutas accesibles por cualquier empleado autenticado (mesero o administrador)
```

## File: routes/proveedorRoutes.js
```javascript
// Todas las rutas de proveedores requieren inicio de sesión
⋮----
// Rutas de administración
```

## File: routes/userRoutes.js
```javascript
// Todas las rutas de usuarios requieren token válido
⋮----
// Endpoint para sincronizar el perfil al iniciar sesión en el cliente móvil
⋮----
// Ver lista de empleados (Admin únicamente)
⋮----
// Saber si la sesión actual puede dar de alta empleados
⋮----
// Alta de empleado. La verificación de "solo la cuenta dueña" vive en el
// controlador, porque no depende del rol sino del correo concreto.
```

## File: scripts/create-admin.js
```javascript
// Determinar ruta de credenciales
⋮----
const createAdmin = async () =>
⋮----
// Conectar a MongoDB
⋮----
// Establecer Claims de Rol en Firebase Auth
⋮----
// Guardar o actualizar en MongoDB Atlas
```

## File: services/pdf_generator.js
```javascript
// Asegurar que exista la carpeta de reportes
⋮----
// Paleta y métricas compartidas por los tres reportes
⋮----
const ANCHO_UTIL = 595.28 - MARGEN * 2; // A4 vertical menos márgenes
const LIMITE_INFERIOR = 841.89 - MARGEN; // Alto A4 menos margen inferior
⋮----
// Fecha local en formato YYYY-MM-DD (toISOString devolvía la fecha en UTC,
// lo que nombraba mal los reportes generados de noche)
const getFormattedDate = (date) =>
⋮----
const formatoMoneda = (valor) =>
⋮----
const formatoFechaHora = (fecha) =>
⋮----
/** Salta de página si no caben `alto` puntos en lo que queda de hoja. */
const asegurarEspacio = (doc, alto) =>
⋮----
/**
 * Devuelve el cursor al margen izquierdo.
 * pdfkit recuerda el último `x` usado: tras escribir una columna derecha, el
 * siguiente `doc.text()` sin coordenadas arrancaba indentado y se partía en
 * varias líneas. Todos los bloques de nivel superior llaman a esto primero.
 */
const alMargen = (doc) =>
⋮----
/** Encabezado común: título, periodo y línea decorativa. */
const dibujarEncabezado = (doc, titulo, subtitulo) =>
⋮----
/** Título de sección subrayado. */
const dibujarSeccion = (doc, texto) =>
⋮----
/** Bloque de resumen: etiqueta a la izquierda, importe a la derecha. */
const dibujarResumen = (doc, filas) =>
⋮----
/** Resalta la ganancia neta en verde o rojo. */
const dibujarGananciaNeta = (doc, etiqueta, monto) =>
⋮----
/**
 * Tabla simple con anchos proporcionales y salto de página automático.
 * @param {string[]} encabezados
 * @param {number[]} anchos Fracciones que deben sumar 1
 * @param {string[][]} filas
 * @param {string} vacio Texto a mostrar cuando no hay filas
 */
const dibujarTabla = (doc, encabezados, anchos, filas, vacio) =>
⋮----
const pintarEncabezado = () =>
⋮----
/** Abre el documento y el stream de salida. */
const iniciarDocumento = (prefijo) =>
⋮----
/** Cierra el documento y resuelve cuando el archivo terminó de escribirse. */
const cerrarDocumento = (doc, stream, outputPath) =>
⋮----
// ---------------------------------------------------------------------------
// Reporte Diario
// ---------------------------------------------------------------------------
exports.generateDailyReport = async (data) =>
⋮----
// ---------------------------------------------------------------------------
// Reporte Semanal (con gráfico de barras)
// ---------------------------------------------------------------------------
exports.generateWeeklyReport = async (data) =>
⋮----
const ALTO_BLOQUE = ALTO_MAX_BARRA + 60; // barras + etiquetas + holgura
⋮----
// Reservar el bloque completo del gráfico antes de dibujar: si no cabía en
// la hoja, las barras se salían del área imprimible.
⋮----
const ejeX = MARGEN + 35;             // deja espacio para el eje Y
⋮----
const baseY = doc.y + ALTO_MAX_BARRA + 20; // línea base
⋮----
// Ejes
⋮----
// Monto encima de la barra
⋮----
// Día debajo del eje
⋮----
// Devolver el cursor debajo del gráfico para lo que siga
⋮----
// ---------------------------------------------------------------------------
// Reporte Mensual
// ---------------------------------------------------------------------------
exports.generateMonthlyReport = async (data) =>
```

## File: services/printer_service.js
```javascript
const nombreImpresora = () =>
⋮----
const leerEstado = () =>
⋮----
const guardarEstado = (estado) =>
⋮----
exports.impresionHabilitada = () =>
⋮----
exports.setImpresionHabilitada = (habilitada) =>
⋮----
const powershell = async (comando) =>
⋮----
exports.estadoCola = async () =>
⋮----
exports.cancelarCola = async () =>
⋮----
const copiarADispositivoWindows = async (ticket, rutaDispositivo) =>
⋮----
/**
 * Comandos de formato ESC/POS para impresoras térmicas
 */
⋮----
const ESC_DOUBLE_SIZE = "\x1D\x21\x11"; // Doble alto y ancho
⋮----
/**
 * Genera la cabecera idéntica a las fotos recibidas.
 */
const generarEncabezado = () =>
⋮----
/**
 * Envía un ticket a la impresora aplicando el formato de las imágenes.
 *
 * @param {string} textTitle Título del ticket (ej. 'Comanda Cocina - Mesa 11' o 'Ticket de Cuenta - Mesa 4')
 * @param {string} textContent Contenido formateado del ticket (platillos, totales, etc.)
 * @param {object} opciones { esCuenta: boolean } (Si es true, agrega el pie "¡Gracias por su preferencia!")
 */
exports.printTicket = async (textTitle, textContent, opciones = {}) =>
⋮----
// Encabezado
⋮----
// Datos de encabezado del ticket
⋮----
// Cuerpo de la comanda o cuenta
⋮----
// Pie de página solo si es ticket de cuenta
⋮----
// Avanzar papel para el corte
⋮----
const guardarSimulado = (motivo) =>
⋮----
// --- Windows: mandar al spooler ---
⋮----
// --- Linux / otros ---
```

## File: swagger/swagger.json
```json
{
  "swagger": "2.0",
  "info": {
    "version": "1.0.0",
    "title": "API POS Marisquería",
    "description": "Especificación interactiva de la API REST del Punto de Venta (POS) para Marisquería."
  },
  "host": "http://192.168.1.85:3000",
  "basePath": "",
  "tags": [
    {
      "name": "Usuarios",
      "description": "Endpoints para gestionar y sincronizar usuarios de Firebase"
    },
    {
      "name": "Productos",
      "description": "Endpoints para el CRUD y operaciones de venta de mariscos"
    }
  ],
  "schemes": [
    "http"
  ],
  "securityDefinitions": {
    "Bearer": {
      "type": "apiKey",
      "name": "Authorization",
      "in": "header",
      "description": "Ingrese el token JWT obtenido de Firebase Auth de la forma: 'Bearer <token>'. Para el modo simulado de prueba como mesero, use 'Bearer mesero-token'. Para administrador, use 'Bearer admin-token'."
    }
  },
  "security": [
    {
      "Bearer": []
    }
  ],
  "paths": {
    "/api/usuarios/sync": {
      "post": {
        "tags": [
          "Usuarios"
        ],
        "summary": "Sincroniza el usuario autenticado de Firebase con MongoDB",
        "description": "Si el usuario no existe en la base de datos de MongoDB, lo crea a partir del token JWT proporcionado.",
        "responses": {
          "200": {
            "description": "Usuario ya registrado"
          },
          "201": {
            "description": "Nuevo usuario sincronizado"
          },
          "401": {
            "description": "No autorizado (token inválido o ausente)"
          }
        }
      }
    },
    "/api/usuarios": {
      "get": {
        "tags": [
          "Usuarios"
        ],
        "summary": "Lista todos los usuarios (Solo Administradores)",
        "responses": {
          "200": {
            "description": "Lista de usuarios"
          },
          "401": {
            "description": "No autorizado"
          },
          "403": {
            "description": "Prohibido (Requiere rol administrador)"
          }
        }
      }
    },
    "/api/productos": {
      "get": {
        "tags": [
          "Productos"
        ],
        "summary": "Consulta general de productos activos",
        "parameters": [
          {
            "name": "categoria",
            "in": "query",
            "description": "Filtro opcional por categoría de mariscos",
            "required": false,
            "type": "string"
          }
        ],
        "responses": {
          "200": {
            "description": "Lista de productos activos"
          },
          "401": {
            "description": "No autorizado"
          }
        }
      },
      "post": {
        "tags": [
          "Productos"
        ],
        "summary": "Registra un nuevo producto (Solo Administradores)",
        "parameters": [
          {
            "name": "body",
            "in": "body",
            "description": "Datos del producto a registrar",
            "required": true,
            "schema": {
              "$ref": "#/definitions/ProductInput"
            }
          }
        ],
        "responses": {
          "201": {
            "description": "Producto creado"
          },
          "400": {
            "description": "Datos de entrada inválidos"
          },
          "401": {
            "description": "No autorizado"
          },
          "403": {
            "description": "Prohibido (Solo administradores)"
          }
        }
      }
    },
    "/api/productos/{id}": {
      "get": {
        "tags": [
          "Productos"
        ],
        "summary": "Consulta individual de un producto",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "description": "ID del producto",
            "required": true,
            "type": "string"
          }
        ],
        "responses": {
          "200": {
            "description": "Detalle del producto"
          },
          "401": {
            "description": "No autorizado"
          },
          "404": {
            "description": "Producto no encontrado"
          }
        }
      },
      "put": {
        "tags": [
          "Productos"
        ],
        "summary": "Actualiza la información de un producto (Solo Administradores)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "description": "ID del producto",
            "required": true,
            "type": "string"
          },
          {
            "name": "body",
            "in": "body",
            "description": "Datos a actualizar",
            "required": true,
            "schema": {
              "$ref": "#/definitions/ProductInput"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Producto actualizado"
          },
          "400": {
            "description": "Campos numéricos negativos"
          },
          "401": {
            "description": "No autorizado"
          },
          "403": {
            "description": "Prohibido"
          },
          "404": {
            "description": "Producto no encontrado o inactivo"
          }
        }
      },
      "delete": {
        "tags": [
          "Productos"
        ],
        "summary": "Baja lógica de un producto (Solo Administradores)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "description": "ID del producto",
            "required": true,
            "type": "string"
          }
        ],
        "responses": {
          "200": {
            "description": "Producto dado de baja (activo cambiado a false)"
          },
          "401": {
            "description": "No autorizado"
          },
          "403": {
            "description": "Prohibido"
          },
          "404": {
            "description": "Producto no encontrado"
          }
        }
      }
    },
    "/api/productos/{id}/vender": {
      "post": {
        "tags": [
          "Productos"
        ],
        "summary": "Vender un producto: Descuenta stock en tiempo real",
        "description": "Resta una cantidad específica del stock/inventario del producto de forma atómica. Retorna error si no hay suficiente stock.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "description": "ID del producto",
            "required": true,
            "type": "string"
          },
          {
            "name": "body",
            "in": "body",
            "required": true,
            "schema": {
              "type": "object",
              "properties": {
                "cantidad": {
                  "type": "integer",
                  "default": 1,
                  "description": "Cantidad de porciones a descontar"
                }
              }
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Venta exitosa y stock actualizado"
          },
          "400": {
            "description": "Cantidad inválida o stock insuficiente"
          },
          "401": {
            "description": "No autorizado"
          },
          "404": {
            "description": "Producto no encontrado o inactivo"
          }
        }
      }
    }
  },
  "definitions": {
    "ProductInput": {
      "type": "object",
      "required": [
        "nombre",
        "descripcion",
        "costo_elaboracion",
        "precio",
        "inventario",
        "categoria"
      ],
      "properties": {
        "nombre": {
          "type": "string",
          "example": "Tacos de Camarón Capeado"
        },
        "descripcion": {
          "type": "string",
          "example": "Deliciosos tacos de camarón rebosados estilo Ensenada con aderezo y col."
        },
        "costo_elaboracion": {
          "type": "number",
          "format": "float",
          "example": 35.5
        },
        "precio": {
          "type": "number",
          "format": "float",
          "example": 70
        },
        "inventario": {
          "type": "integer",
          "example": 100
        },
        "categoria": {
          "type": "string",
          "example": "Especialidades"
        }
      }
    }
  }
}
```

## File: .gitignore
```
.env
.env.*
!.env.example
firebase-service-account.json
```

## File: app.js
```javascript
// Middlewares globales
⋮----
// Servir archivos estáticos si es necesario
⋮----
// Interfaz Interactiva de Pruebas (Swagger)
⋮----
// Rutas de la API
⋮----
// Archivos generados por la aplicación.
// Se crean las carpetas al arrancar para que express.static no sirva un 404
// silencioso la primera vez que se instala el backend en otra máquina.
⋮----
// Imágenes de los platillos (las consume Image.network del cliente Flutter)
⋮----
// Reportes PDF descargables desde el celular o el navegador
⋮----
// Ruta Raíz con Interfaz Gráfica Premium para el panel
⋮----
// Manejo de rutas no encontradas (404)
```

## File: mock_printer.txt
```
========================================
        POS-ATLANTIC MARISQUERÍA        
========================================
Ticket: Comanda Cocina - Mesa 3
Fecha: 4/8/2026, 10:41:43 p.m.
----------------------------------------
Mesero: admin2
Platillos a Preparar:
- [x2] ijfiaf (Normal)
- [x2] hola (Normal)

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA        
========================================
Ticket: Ticket de Cuenta - Mesa 3
Fecha: 4/8/2026, 10:43:03 p.m.
----------------------------------------
ijfiaf x2 @ $100.00 = $200.00
hola x2 @ $6.00 = $12.00
----------------------------------------
Subtotal original: $212.00
Descuento aplicado: 0%
Total Final a Pagar: $212.00

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA        
========================================
Ticket: Comanda Cocina - Mesa 5
Fecha: 9/8/2026, 12:19:52 a.m.
----------------------------------------
Mesero: admin2
Platillos a Preparar:
- [x2] hola (Normal)
- [x1] ijfiaf (Normal)

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA        
========================================
Ticket: Comanda Cocina - Mesa 2
Fecha: 9/8/2026, 12:21:07 a.m.
----------------------------------------
Mesero: admin2
Platillos a Preparar:
- [x1] hola (Término medio) [Notas: No cebolla ]
- [x2] ijfiaf (Normal)

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA        
========================================
Ticket: Ticket de Cuenta - Mesa 2
Fecha: 9/8/2026, 12:29:26 a.m.
----------------------------------------
hola x1 @ $6.00 = $6.00
ijfiaf x2 @ $100.00 = $200.00
----------------------------------------
Subtotal original: $206.00
Descuento aplicado: 0%
Total Final a Pagar: $206.00

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA        
========================================
Ticket: Ticket de Cuenta - Mesa 5
Fecha: 9/8/2026, 12:29:30 a.m.
----------------------------------------
hola x2 @ $6.00 = $12.00
ijfiaf x1 @ $100.00 = $100.00
----------------------------------------
Subtotal original: $112.00
Descuento aplicado: 0%
Total Final a Pagar: $112.00

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA        
========================================
Ticket: Comanda Cocina - Mesa 1
Fecha: 9/8/2026, 12:44:15 a.m.
----------------------------------------
Mesero: admin2
Platillos a Preparar:
- [x1] ijfiaf (Sin cebolla)

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Prueba QA apagada
Fecha: 14/8/2026, 2:38:33 a.m.
----------------------------------------
Contenido de prueba
========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 80
Fecha: 14/8/2026, 2:39:22 a.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 55
Fecha: 14/8/2026, 2:39:22 a.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Ticket de Cuenta - Mesa 55
Fecha: 14/8/2026, 2:39:22 a.m.
----------------------------------------
Camarones Coco x1 @ $40.00 = $40.00
----------------------------------------
Subtotal original: $40.00
Descuento aplicado: 0%
Total Final a Pagar: $40.00

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 55
Fecha: 14/8/2026, 2:39:23 a.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 80
Fecha: 14/8/2026, 2:58:12 a.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 55
Fecha: 14/8/2026, 2:58:13 a.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Ticket de Cuenta - Mesa 55
Fecha: 14/8/2026, 2:58:13 a.m.
----------------------------------------
Camarones Coco x1 @ $40.00 = $40.00
----------------------------------------
Subtotal original: $40.00
Descuento aplicado: 0%
Total Final a Pagar: $40.00

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 55
Fecha: 14/8/2026, 2:58:13 a.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 80
Fecha: 28/8/2026, 3:07:52 p.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 55
Fecha: 28/8/2026, 3:07:52 p.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Ticket de Cuenta - Mesa 55
Fecha: 28/8/2026, 3:07:52 p.m.
----------------------------------------
Camarones Coco x1 @ $40.00 = $40.00
----------------------------------------
Subtotal original: $40.00
Descuento aplicado: 0%
Total Final a Pagar: $40.00

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 55
Fecha: 28/8/2026, 3:07:52 p.m.
----------------------------------------
Mesero: Administrador General
Platillos a Preparar:
- [x1] Camarones Coco

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 3
Fecha: 28/8/2026, 4:21:32 p.m.
----------------------------------------
Mesero: admin2
Platillos a Preparar:
- [x1] Filete Empanizado (Normal)
- [x1] Caldo de Camarón (Normal)
- [x1] Cazuela de Mariscos (Normal)

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Adicional Cocina - Mesa 3
Fecha: 28/8/2026, 4:22:44 p.m.
----------------------------------------
Nuevos Insumos:
- [x1] Vuelve a la Vida (Adicional) (Normal)

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Ticket de Cuenta - Mesa 3
Fecha: 28/8/2026, 4:23:20 p.m.
----------------------------------------
Filete Empanizado x1 @ $140.00 = $140.00
Caldo de Camarón x1 @ $110.00 = $110.00
Cazuela de Mariscos x1 @ $130.00 = $130.00
Vuelve a la Vida x1 @ $115.00 = $115.00
----------------------------------------
Subtotal original: $495.00
Descuento aplicado: 0%
Total Final a Pagar: $495.00

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Prueba QA apagada
Fecha: 28/8/2026, 5:37:14 p.m.
----------------------------------------
Contenido de prueba
========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Comanda Cocina - Mesa 5
Fecha: 28/8/2026, 5:45:17 p.m.
----------------------------------------
Mesero: admin2
Platillos a Preparar:
- [x1] Canasta de maruscos (Sin aguacate)
- [x1] Coctel de Camarón (Sin cebolla)

========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Prueba FALLBACK por nombre
Fecha: 28/8/2026, 5:55:25 p.m.
----------------------------------------
Cuerpo de prueba del plan B (WritePrinter por PRINTER_NAME).
========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Prueba FALLBACK por nombre (POS-58C)
Fecha: 28/8/2026, 5:56:30 p.m.
----------------------------------------
Plan B: bytes crudos al spooler por PRINTER_NAME via WritePrinter.
========================================
      ¡Gracias por su preferencia!
========================================






========================================
        POS-ATLANTIC MARISQUERÍA
========================================
Ticket: Prueba PLAN B
Fecha: 28/8/2026, 5:58:58 p.m.
----------------------------------------
cuerpo
========================================
      ¡Gracias por su preferencia!
========================================
```

## File: package.json
```json
{
  "name": "pos-marisqueria-backend",
  "version": "1.0.0",
  "description": "Backend API REST for Seafood POS system",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "firebase-admin": "^12.1.0",
    "mongoose": "^8.3.1",
    "multer": "^2.2.0",
    "pdfkit": "^0.19.1",
    "swagger-ui-express": "^5.0.0"
  },
  "devDependencies": {
    "nodemon": "^3.1.0"
  }
}
```

## File: printer_state.json
```json
{
  "impresionHabilitada": true
}
```

## File: server.js
```javascript
// Cargar variables de entorno lo antes posible
⋮----
// Iniciar servidor y conectar base de datos
const startServer = async () =>
⋮----
// Conectar a MongoDB
⋮----
// Escuchar peticiones
```
