require('dotenv').config();
const admin = require('firebase-admin');
const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/db');

const path = require('path');
const fs = require('fs');

// Determinar ruta de credenciales
const credentialsPath = process.env.FIREBASE_CREDENTIALS_PATH 
  ? path.resolve(process.env.FIREBASE_CREDENTIALS_PATH)
  : path.join(__dirname, '../firebase-service-account.json');

if (fs.existsSync(credentialsPath)) {
  const serviceAccount = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
  if (admin.apps.length === 0) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }
  console.log('Firebase SDK inicializado.');
} else {
  console.error('Error: firebase-service-account.json no encontrado. Es necesario para crear el administrador en Firebase.');
  process.exit(1);
}

const createAdmin = async () => {
  const email = 'mariscosatla@gmail.com';
  const password = process.argv[2] || 'CroSstal64';
  const nombre = 'Administrador General';

  try {
    // Conectar a MongoDB
    await connectDB();

    console.log(`Buscando usuario ${email} en Firebase Auth...`);
    let fbUser;
    try {
      fbUser = await admin.auth().getUserByEmail(email);
      console.log(`El usuario ${email} ya existe en Firebase (UID: ${fbUser.uid}).`);
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        console.log(`Creando usuario en Firebase Auth...`);
        fbUser = await admin.auth().createUser({
          email,
          password,
          displayName: nombre,
        });
        console.log(`Usuario creado exitosamente en Firebase (UID: ${fbUser.uid}).`);
      } else {
        throw err;
      }
    }

    // Establecer Claims de Rol en Firebase Auth
    await admin.auth().setCustomUserClaims(fbUser.uid, { rol: 'administrador' });
    console.log('Claims de administrador asignadas en Firebase.');

    // Guardar o actualizar en MongoDB Atlas
    console.log(`Sincronizando con MongoDB Atlas...`);
    let user = await User.findById(fbUser.uid);
    if (!user) {
      user = new User({
        _id: fbUser.uid,
        email,
        nombre,
        rol: 'administrador'
      });
      await user.save();
      console.log('Usuario administrador guardado en MongoDB Atlas.');
    } else {
      user.rol = 'administrador';
      user.nombre = nombre;
      await user.save();
      console.log('Perfil de administrador actualizado en MongoDB Atlas.');
    }

    console.log(`===================================================`);
    console.log(`🎉 Administrador inicial configurado con éxito:`);
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Contraseña: ${password}`);
    console.log(`===================================================`);
    process.exit(0);
  } catch (error) {
    console.error('Error al crear administrador:', error);
    process.exit(1);
  }
};

createAdmin();
