// Cuenta dueña del sistema. Es la ÚNICA que puede dar de alta empleados y
// asignar el rol de administrador; el resto de administradores puede operar
// el POS pero no crear cuentas nuevas ni repartir privilegios.
//
// El middleware de autenticación ya trata este correo como administrador
// aunque su documento en MongoDB diga otra cosa (ver middleware/auth.js).
const SUPER_ADMIN_EMAIL = 'mariscosatla@gmail.com';

const ROLES = ['administrador', 'vendedor', 'consultor'];

const esSuperAdmin = (usuario) =>
  !!usuario && typeof usuario.email === 'string' &&
  usuario.email.trim().toLowerCase() === SUPER_ADMIN_EMAIL;

const esRolValido = (rol) => typeof rol === 'string' && ROLES.includes(rol);

module.exports = { SUPER_ADMIN_EMAIL, ROLES, esSuperAdmin, esRolValido };