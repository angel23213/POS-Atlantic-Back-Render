const express = require('express');
const router = express.Router();
const proveedorController = require('../controllers/proveedorController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

// Todas las rutas de proveedores requieren inicio de sesión
router.use(authMiddleware);

// Rutas de administración
router.get('/', authorizeRoles('administrador'), proveedorController.getProveedores);
router.post('/', authorizeRoles('administrador'), proveedorController.createProveedor);
router.put('/:id', authorizeRoles('administrador'), proveedorController.updateProveedor);
router.delete('/:id', authorizeRoles('administrador'), proveedorController.deleteProveedor);

module.exports = router;