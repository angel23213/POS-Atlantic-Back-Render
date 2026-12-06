// Cargar variables de entorno lo antes posible
require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 3000;

// Iniciar servidor y conectar base de datos
const startServer = async () => {
  try {
    // Conectar a MongoDB
    await connectDB();

    // Escuchar peticiones
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`===================================================`);
      console.log(`🚀 Servidor backend corriendo en puerto ${PORT}`);
      console.log(
        `📄 Documentación Swagger disponible en: http://localhost:${PORT}/api-docs`,
      );
      console.log(`===================================================`);
    });
  } catch (error) {
    console.error(`Error al iniciar el servidor: ${error.message}`);
    process.exit(1);
  }
};

startServer();
