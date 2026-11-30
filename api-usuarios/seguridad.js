// seguridad.js
// Middleware de seguridad. Este archivo es idéntico en los 3 servicios
// (cada servicio es su propio contexto de build de Docker, por eso se duplica).
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

// Tope de registros en memoria para que el servicio no crezca sin límite
const MAX_REGISTROS = 1000;

// ─── CORS con lista de orígenes permitidos ───
const ORIGENES_PERMITIDOS = (process.env.CORS_ORIGINS || 'http://localhost:5500,http://127.0.0.1:5500')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

function cors(req, res, next) {
  const origen = req.headers.origin;
  res.header('Vary', 'Origin');
  if (origen && ORIGENES_PERMITIDOS.includes(origen)) {
    res.header('Access-Control-Allow-Origin', origen);
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, x-api-key');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
}

// ─── Autenticación por API key (solo para POST/PUT/DELETE) ───
const LARGO_MINIMO_KEY = 16;
function claveValida(clave) {
  return Boolean(clave) && clave.trim().length >= LARGO_MINIMO_KEY;
}

if (!process.env.API_KEY) {
  console.warn('AVISO: API_KEY no está definida. POST/PUT/DELETE responderán 503 hasta configurarla.');
} else if (!claveValida(process.env.API_KEY)) {
  console.warn(`AVISO: API_KEY es demasiado corta (mínimo ${LARGO_MINIMO_KEY} caracteres). POST/PUT/DELETE responderán 503.`);
}

function hash(valor) {
  return crypto.createHash('sha256').update(String(valor)).digest();
}

function exigirApiKey(req, res, next) {
  const esperada = process.env.API_KEY;
  if (!claveValida(esperada)) {
    return res.status(503).json({ error: 'Servicio no configurado: falta API_KEY o es demasiado corta (mínimo 16 caracteres)' });
  }
  const recibida = req.get('x-api-key');
  // Se comparan hashes (misma longitud siempre) para que timingSafeEqual no falle
  if (!recibida || !crypto.timingSafeEqual(hash(recibida), hash(esperada))) {
    return res.status(401).json({ error: 'API key inválida o ausente (header x-api-key)' });
  }
  next();
}

// ─── Límite de peticiones por IP ───
const limitador = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas peticiones, intenta de nuevo en un minuto' },
});

// ─── Id de ruta: entero positivo o null ───
function parsearId(valor) {
  return /^\d+$/.test(String(valor)) && Number(valor) > 0 ? Number(valor) : null;
}

// ─── Manejador central de errores (sin exponer stack traces) ───
// eslint-disable-next-line no-unused-vars
function manejarErrores(err, req, res, next) {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo de la petición excede el límite de 10kb' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON inválido' });
  }
  console.error('Error interno:', err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { MAX_REGISTROS, cors, exigirApiKey, limitador, parsearId, manejarErrores };
