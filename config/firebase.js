const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const isMock = process.env.FIREBASE_MOCK === 'true';

let firebaseApp = null;

if (!isMock) {
  try {
    let serviceAccount = null;

    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    } else {
      const credentialsPath = process.env.FIREBASE_CREDENTIALS_PATH
        ? path.resolve(process.env.FIREBASE_CREDENTIALS_PATH)
        : path.join(__dirname, '../firebase-service-account.json');

      if (fs.existsSync(credentialsPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
      }
    }

    if (serviceAccount) {
      if (!admin.apps.length) {
        firebaseApp = admin.initializeApp({
          credential: admin.credential.cert(serviceAccount)
        });
      } else {
        firebaseApp = admin.app();
      }
      console.log('Firebase Admin SDK inicializado correctamente.');
    } else {
      console.warn(
        'ADVERTENCIA: No se encontraron credenciales de Firebase (ni JSON en env ni archivo). Activa FIREBASE_MOCK=true para pruebas locales.'
      );
    }
  } catch (error) {
    console.error(`Error al inicializar Firebase Admin SDK: ${error.message}`);
  }
} else {
  console.log('Modo Firebase: MOCK (Simulado). No se requiere archivo de credenciales.');
}

module.exports = {
  admin,
  firebaseApp,
  isMock
};