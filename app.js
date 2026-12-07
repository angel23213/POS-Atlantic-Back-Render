const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger/swagger.json');

const productRoutes = require('./routes/productRoutes');
const userRoutes = require('./routes/userRoutes');
const orderRoutes = require('./routes/orderRoutes');
const proveedorRoutes = require('./routes/proveedorRoutes');
const pagoRoutes = require('./routes/pagoRoutes');
const inventarioRoutes = require('./routes/inventarioRoutes');
const impresionRoutes = require('./routes/impresionRoutes');
const externosRoutes = require('./routes/externosRoutes');

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());

// Servir archivos estáticos si es necesario
app.use(express.static(path.join(__dirname, 'public')));

// Interfaz Interactiva de Pruebas (Swagger)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Rutas de la API
app.use('/api/productos', productRoutes);
app.use('/api/usuarios', userRoutes);
app.use('/api/pedidos', orderRoutes);
app.use('/api/proveedores', proveedorRoutes);
app.use('/api/pagos', pagoRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/impresion', impresionRoutes);
app.use('/api/externos', externosRoutes);

// Archivos generados por la aplicación.
const uploadsDir = path.join(__dirname, 'uploads');
const reportsDir = path.join(__dirname, 'reports');
[uploadsDir, reportsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Imágenes de los platillos (las consume Image.network del cliente Flutter)
app.use('/uploads', express.static(uploadsDir));

// Reportes PDF descargables desde el celular o el navegador
app.use('/reports', express.static(reportsDir));

// Ruta Raíz con Interfaz Gráfica Premium para el panel
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>API POS Marisquería - Panel de Control</title>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap" rel="stylesheet">
      <style>
        :root {
          --bg-color: #0b0f19;
          --panel-bg: rgba(255, 255, 255, 0.03);
          --border-color: rgba(255, 255, 255, 0.08);
          --accent-blue: #00d2ff;
          --accent-teal: #00f5d4;
          --text-primary: #f3f4f6;
          --text-secondary: #9ca3af;
        }

        body {
          margin: 0;
          font-family: 'Outfit', sans-serif;
          background-color: var(--bg-color);
          background-image: 
            radial-gradient(at 0% 0%, rgba(0, 210, 255, 0.1) 0px, transparent 50%),
            radial-gradient(at 100% 100%, rgba(0, 245, 212, 0.15) 0px, transparent 50%);
          color: var(--text-primary);
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          overflow-x: hidden;
        }

        .container {
          width: 90%;
          max-width: 800px;
          padding: 3rem;
          background: var(--panel-bg);
          border: 1px solid var(--border-color);
          backdrop-filter: blur(20px);
          border-radius: 24px;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3);
          text-align: center;
          transition: transform 0.3s ease;
        }

        .container:hover {
          transform: translateY(-5px);
        }

        h1 {
          font-size: 3rem;
          font-weight: 800;
          margin: 0 0 1rem;
          background: linear-gradient(135deg, var(--accent-blue), var(--accent-teal));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        p.subtitle {
          font-size: 1.2rem;
          color: var(--text-secondary);
          margin-bottom: 2.5rem;
          font-weight: 300;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          padding: 0.5rem 1.5rem;
          border-radius: 50px;
          background: rgba(0, 245, 212, 0.1);
          color: var(--accent-teal);
          font-weight: 600;
          font-size: 0.9rem;
          letter-spacing: 1px;
          text-transform: uppercase;
          margin-bottom: 2rem;
          border: 1px solid rgba(0, 245, 212, 0.2);
        }

        .status-dot {
          width: 10px;
          height: 10px;
          background-color: var(--accent-teal);
          border-radius: 50%;
          margin-right: 10px;
          box-shadow: 0 0 10px var(--accent-teal);
          animation: pulse 1.5s infinite;
        }

        .endpoints-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 1.5rem;
          margin-top: 2rem;
          text-align: left;
        }

        .card {
          padding: 1.5rem;
          background: rgba(255, 255, 255, 0.01);
          border: 1px solid var(--border-color);
          border-radius: 16px;
          transition: all 0.3s ease;
        }

        .card:hover {
          background: rgba(255, 255, 255, 0.03);
          border-color: rgba(0, 210, 255, 0.3);
        }

        .card h3 {
          margin: 0 0 0.5rem;
          font-size: 1.1rem;
          color: var(--accent-blue);
        }

        .card p {
          margin: 0;
          font-size: 0.9rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }

        .btn-interactive {
          margin-top: 3rem;
          display: inline-flex;
          align-items: center;
          padding: 1rem 2.5rem;
          font-size: 1.1rem;
          font-weight: 600;
          color: #000;
          background: linear-gradient(135deg, var(--accent-blue), var(--accent-teal));
          border: none;
          border-radius: 12px;
          cursor: pointer;
          text-decoration: none;
          box-shadow: 0 10px 25px rgba(0, 245, 212, 0.3);
          transition: all 0.3s ease;
        }

        .btn-interactive:hover {
          transform: translateY(-2px);
          box-shadow: 0 15px 30px rgba(0, 245, 212, 0.5);
        }

        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.5; }
          100% { transform: scale(1); opacity: 1; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="status-badge">
          <span class="status-dot"></span>
          Servidor Activo
        </div>
        <h1>POS Marisquería API</h1>
        <p class="subtitle">Servicios de Backend en Node.js y Express con Base de Datos MongoDB y Seguridad Firebase Auth.</p>
        
        <div class="endpoints-grid">
          <div class="card">
            <h3>🔑 Autenticación</h3>
            <p>Middleware que valida tokens JWT de Firebase y controla permisos por rol.</p>
          </div>
          <div class="card">
            <h3>🐙 Catálogo CRUD</h3>
            <p>Operaciones de alta, baja lógica y consultas de platillos marinos.</p>
          </div>
          <div class="card">
            <h3>⚡ Venta y Stock</h3>
            <p>Operaciones atómicas para decrementar inventario en tiempo real al vender.</p>
          </div>
        </div>

        <a href="/api-docs" class="btn-interactive">Ir a Swagger (Interfaz de Pruebas)</a>
      </div>
    </body>
    </html>
  `);
});

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
  res.status(404).json({ mensaje: 'Recurso no encontrado en el servidor backend.' });
});

// Manejo centralizado de errores
app.use((err, req, res, next) => {
  console.error('Error no controlado en Express:', err);
  res.status(err.status || 500).json({
    mensaje: err.message || 'Error interno del servidor.'
  });
});

module.exports = app;