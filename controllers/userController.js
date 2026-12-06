const User = require('../models/User');
const { admin, isMock } = require('../config/firebase');
const { SUPER_ADMIN_EMAIL, ROLES, esSuperAdmin } = require('../constants/roles');

const normalizarRol = (rol) => {
  if (rol === 'mesero') return 'vendedor';
  return ROLES.includes(rol) ? rol : 'vendedor';
};

// Sincronizar usuario (crear si no existe en MongoDB)
exports.syncUser = async (req, res) => {
  try {
    // req.user proviene del middleware de autenticación que valida el Token de Firebase
    const { uid, email, nombre, rol } = req.user;
    const correoNormalizado = (email || '').trim().toLowerCase();
    const rolNormalizado = esSuperAdmin({ email: correoNormalizado })
      ? 'administrador'
      : normalizarRol(rol);

    let user = await User.findById(uid);

    if (!user) {
      user = new User({
        _id: uid,
        email: correoNormalizado,
        nombre: nombre || (correoNormalizado ? correoNormalizado.split('@')[0] : 'Usuario'),
        rol: rolNormalizado,
        activo: true
      });
      await user.save();
      console.log(`Nuevo usuario registrado en MongoDB: ${correoNormalizado} con rol: ${user.rol}`);
    } else {
      let huboCambios = false;

      if (rolNormalizado && user.rol !== rolNormalizado) {
        user.rol = rolNormalizado;
        huboCambios = true;
      }

      if (nombre && user.nombre !== nombre) {
        user.nombre = nombre;
        huboCambios = true;
      }

      if (huboCambios) {
        await user.save();
        console.log(`Perfil actualizado en MongoDB para ${correoNormalizado}: rol=${user.rol}`);
      }
    }

    res.status(200).json({ mensaje: 'Usuario sincronizado con éxito.', usuario: user });
  } catch (error) {
    console.error('Error al sincronizar usuario:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al sincronizar usuario.' });
  }
};

// Obtener todos los usuarios (Solo Admin)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({});
    res.status(200).json(users);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({ mensaje: 'Error interno del servidor al obtener usuarios.' });
  }
};

// Saber si el usuario autenticado puede dar de alta empleados.
// Lo usa la app para mostrar u ocultar el botón de "Nuevo Empleado".
exports.getPermisos = async (req, res) => {
  res.status(200).json({
    puede_gestionar_empleados: esSuperAdmin(req.user),
    email: req.user.email
  });
};

// Alta de empleado (SOLO la cuenta dueña: mariscosatla@gmail.com)
//
// Crea la cuenta en Firebase Auth (para que pueda iniciar sesión), le pone el
// claim del rol y la registra en MongoDB. Las tres cosas deben quedar
// consistentes: si MongoDB falla, se borra el usuario de Firebase para no
// dejar una cuenta huérfana que pueda entrar sin perfil.
exports.createEmployee = async (req, res) => {
  try {
    if (!esSuperAdmin(req.user)) {
      return res.status(403).json({
        mensaje: `Solo la cuenta ${SUPER_ADMIN_EMAIL} puede dar de alta empleados.`
      });
    }

    const { email, password, nombre, rol } = req.body;

    if (!email || !password || !nombre || !rol) {
      return res.status(400).json({ mensaje: 'Nombre, correo, contraseña y rol son obligatorios.' });
    }

    const correo = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      return res.status(400).json({ mensaje: 'El correo electrónico no tiene un formato válido.' });
    }

    // Firebase exige mínimo 6 caracteres; se valida aquí para dar un mensaje claro
    if (String(password).length < 6) {
      return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 6 caracteres.' });
    }

    const rolAsignar = rol === 'mesero' ? 'vendedor' : rol;
    if (!ROLES.includes(rolAsignar)) {
      return res.status(400).json({ mensaje: `El rol debe ser uno de: ${ROLES.join(', ')}.` });
    }

    // Evitar duplicados antes de tocar Firebase. Va primero que el chequeo de
    // modo mock para que el mensaje sea el útil ("ya existe") en vez del
    // genérico de configuración.
    const yaExiste = await User.findOne({ email: correo });
    if (yaExiste) {
      return res.status(409).json({ mensaje: `Ya existe un usuario registrado con el correo ${correo}.` });
    }

    if (isMock) {
      return res.status(503).json({
        mensaje: 'El alta de empleados requiere Firebase real. Pon FIREBASE_MOCK=false en el .env del servidor.'
      });
    }

    // 1. Crear la cuenta en Firebase Auth
    let fbUser;
    try {
      fbUser = await admin.auth().createUser({
        email: correo,
        password,
        displayName: nombre
      });
    } catch (errorFirebase) {
      if (errorFirebase.code === 'auth/email-already-exists') {
        return res.status(409).json({ mensaje: `El correo ${correo} ya está registrado en el sistema de acceso.` });
      }
      if (errorFirebase.code === 'auth/invalid-password') {
        return res.status(400).json({ mensaje: 'La contraseña no cumple los requisitos mínimos de seguridad.' });
      }
      throw errorFirebase;
    }

    // 2. Guardar el rol como claim para que viaje dentro del token de sesión
    try {
      await admin.auth().setCustomUserClaims(fbUser.uid, { rol: rolAsignar });
    } catch (errorClaims) {
      await admin.auth().deleteUser(fbUser.uid).catch(() => {});
      throw errorClaims;
    }

    // 3. Registrar el perfil en MongoDB
    try {
      const nuevoUsuario = new User({
        _id: fbUser.uid,
        email: correo,
        nombre: String(nombre).trim(),
        rol: rolAsignar,
        activo: true
      });
      await nuevoUsuario.save();

      console.log(`Usuario dado de alta por ${req.user.email}: ${correo} (${rolAsignar})`);
      res.status(201).json({
        mensaje: `Usuario "${nuevoUsuario.nombre}" registrado como ${rolAsignar}.`,
        usuario: nuevoUsuario
      });
    } catch (errorMongo) {
      // Revertir el alta en Firebase para no dejar una cuenta sin perfil
      await admin.auth().deleteUser(fbUser.uid).catch(() => {});
      throw errorMongo;
    }
  } catch (error) {
    console.error('Error al dar de alta usuario:', error);
    res.status(500).json({ mensaje: `Error interno del servidor al dar de alta el usuario: ${error.message}` });
  }
};