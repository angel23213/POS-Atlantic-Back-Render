const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Consulta pública del menú (sin requerir inicio de sesión)
router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);

// Todas las operaciones de gestión y venta requieren autenticación previa
router.use(authMiddleware);

// Rutas restringidas únicamente para administradores
router.post('/', authorizeRoles('administrador'), upload.single('imagen'), productController.createProduct);
router.put('/:id', authorizeRoles('administrador'), upload.single('imagen'), productController.updateProduct);
router.delete('/:id', authorizeRoles('administrador'), productController.deleteProduct);

// Venta directa: solo vendedor o administrador
router.post('/:id/vender', authorizeRoles('vendedor', 'administrador'), productController.sellProduct);

module.exports = router;