const express = require('express');
const router = express.Router();
const impresionController = require('../controllers/impresionController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

// Todas las rutas requieren sesión
router.use(authMiddleware);

// Consultar estado (interruptor + tickets pendientes). Cualquier empleado
// autenticado puede verlo para saber si sus comandas se están imprimiendo.
router.get('/estado', impresionController.getEstado);

// Operaciones restringidas al Administrador
router.put('/habilitada', authorizeRoles('administrador'), impresionController.setHabilitada);
router.delete('/cola', authorizeRoles('administrador'), impresionController.cancelarCola);

module.exports = router;
