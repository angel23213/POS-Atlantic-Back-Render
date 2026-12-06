const express = require('express');
const router = express.Router();
const inventarioController = require('../controllers/inventarioController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

// Todas las rutas de inventario requieren inicio de sesión
router.use(authMiddleware);

// Rutas de administración de almacén
router.get('/', authorizeRoles('administrador'), inventarioController.getInsumos);
router.post('/:id/ajustar', authorizeRoles('administrador'), inventarioController.adjustStock);

module.exports = router;
