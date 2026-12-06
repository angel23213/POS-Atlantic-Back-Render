const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

router.use(authMiddleware);

// Sincronizar perfil al iniciar sesión
router.post('/sync', userController.syncUser);

// Rutas exclusivas de administración
router.get('/', authorizeRoles('administrador'), userController.getAllUsers);
router.get('/permisos', authorizeRoles('administrador'), userController.getPermisos);
router.post('/', authorizeRoles('administrador'), userController.createEmployee);

module.exports = router;