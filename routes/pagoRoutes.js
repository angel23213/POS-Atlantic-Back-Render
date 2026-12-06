const express = require('express');
const router = express.Router();
const pagoController = require('../controllers/pagoController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

// Todas las rutas de pagos requieren inicio de sesión
router.use(authMiddleware);

// Rutas protegidas para Administrador
router.get('/', authorizeRoles('administrador'), pagoController.getPagosDelDia);
router.post('/', authorizeRoles('administrador'), pagoController.createPago);

module.exports = router;
