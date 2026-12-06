const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

router.use(authMiddleware);

// Rutas accesibles por vendedor y administrador
router.post('/', authorizeRoles('vendedor', 'administrador'), orderController.createOrder);
router.get('/activos', authorizeRoles('vendedor', 'administrador'), orderController.getActiveOrders);
router.put('/:id', authorizeRoles('vendedor', 'administrador'), orderController.updateOrder);
router.get('/mis-pedidos-hoy', authorizeRoles('vendedor', 'administrador'), orderController.getWaiterTodayHistory);

// Rutas restringidas únicamente para Administrador
router.post('/:id/cobrar', authorizeRoles('administrador'), orderController.checkoutOrder);
router.post('/cierre-caja', authorizeRoles('administrador'), orderController.closeRegister);
router.get('/semana', authorizeRoles('administrador'), orderController.getWeeklyHistory);
router.post('/reporte-pdf', authorizeRoles('administrador'), orderController.generateReport);

module.exports = router;