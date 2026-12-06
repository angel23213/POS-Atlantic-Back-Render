const { admin, firebaseApp, isMock } = require('../config/firebase');
const User = require('../models/User');
const { SUPER_ADMIN_EMAIL, ROLES } = require('../constants/roles');

const normalizarRol = (rol) => {
  if (rol === 'mesero') return 'vendedor';
  return ROLES.includes(rol) ? rol : 'vendedor';
};

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        mensaje: 'Acceso no autorizado. No se proporcionó el token de autorización (Bearer Token).'
      });
    }

    const token = authHeader.split(' ')[1];

    if (isMock) {
      let mockUser = {
        uid: 'mock-user-123',
        email: 'vendedor.test@marisqueria.com',
        nombre: 'Vendedor de Prueba',
        rol: 'vendedor'
      };

      if (token === 'admin-token') {
        mockUser = {
          uid: 'mock-admin-456',
          email: SUPER_ADMIN_EMAIL,
          nombre: 'Administrador General',
          rol: 'administrador'
        };
      } else if (token === 'consultor-token') {
        mockUser = {
          uid: 'mock-consultor-789',
          email: 'consultor.test@marisqueria.com',
          nombre: 'Consultor de Prueba',
          rol: 'consultor'
        };
      }

      req.user = mockUser;
      return next();
    }

    if (!firebaseApp && !admin.apps.length) {
      return res.status(503).json({
        mensaje: 'Servicio de autenticación Firebase no inicializado en el servidor.'
      });
    }

    // Modo producción con Firebase Admin SDK
    try {
      const decodedToken = await admin.auth().verifyIdToken(token);
      const uid = decodedToken.uid;
      const email = (decodedToken.email || '').trim().toLowerCase();

      const userDb = await User.findById(uid);

      if (userDb && userDb.activo === false && email !== SUPER_ADMIN_EMAIL) {
        return res.status(403).json({
          mensaje: 'Tu cuenta se encuentra inactiva. Contacta al administrador.'
        });
      }

      let rol = 'vendedor';
      if (email === SUPER_ADMIN_EMAIL) {
        rol = 'administrador';
      } else if (userDb && userDb.rol) {
        rol = normalizarRol(userDb.rol);
      } else if (decodedToken.rol) {
        rol = normalizarRol(decodedToken.rol);
      }

      req.user = {
        uid,
        email,
        nombre: userDb ? userDb.nombre : (decodedToken.name || email.split('@')[0]),
        rol
      };

      next();
    } catch (firebaseError) {
      console.error('Error de verificación de Firebase Token:', firebaseError.message);
      return res.status(401).json({
        mensaje: 'Token inválido o expirado.',
        error: firebaseError.message
      });
    }
  } catch (error) {
    console.error('Error en el middleware de autenticación:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor en autenticación.' });
  }
};

// Middleware para restringir acceso por roles
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return res.status(403).json({
        mensaje: 'Permiso denegado. No tienes los privilegios necesarios para realizar esta acción.'
      });
    }
    next();
  };
};

module.exports = {
  authMiddleware,
  authorizeRoles
};