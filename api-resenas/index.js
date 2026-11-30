// api-resenas/index.js
// Microservicio "puente": conecta juegos con usuarios via HTTP
require('dotenv').config();
const express = require('express');
const { MAX_REGISTROS, cors, exigirApiKey, limitador, parsearId, manejarErrores } = require('./seguridad');
const app = express();

// CORS: solo los orígenes de CORS_ORIGINS pueden consumir este servicio
app.use(cors);

// Límite de peticiones por IP
app.use(limitador);

app.use(express.json({ limit: '10kb' }));

// URLs de los otros microservicios, leídas del .env
// Local: http://localhost:3000 / http://localhost:3001
// Docker Compose: http://api-juegos:3000 / http://api-usuarios:3001
const URL_API_JUEGOS = process.env.URL_API_JUEGOS;
const URL_API_USUARIOS = process.env.URL_API_USUARIOS;

let resenas = [
  { id: 1, juegoId: 1, usuarioId: 1, calificacion: 5, comentario: 'Obra maestra, mundo abierto increíble', fecha: '2024-02-01' },
  { id: 2, juegoId: 1, usuarioId: 2, calificacion: 4, comentario: 'Muy bueno pero el clima me frustra un poco', fecha: '2024-02-15' },
  { id: 3, juegoId: 3, usuarioId: 1, calificacion: 5, comentario: 'El mejor souls-like hasta la fecha', fecha: '2024-04-03' },
];
let nextId = 4;

const PORT = process.env.PORT || 3002;

// ─── Funciones auxiliares: consultan a los otros microservicios por HTTP ───
// Devuelven: true (existe), false (el servicio respondió que no existe)
// o null (no se pudo consultar: timeout, caída, 429 o cualquier estado inesperado)
async function consultar(url, nombre) {
  try {
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (respuesta.ok) return true;
    if (respuesta.status === 404 || respuesta.status === 400) return false; // no existe
    return null; // cualquier otro estado (429, 5xx, ...): no se pudo consultar
  } catch (error) {
    console.error(`Error consultando ${nombre}:`, error.message);
    return null;
  }
}

function existeJuego(id) {
  return consultar(`${URL_API_JUEGOS}/juegos/${encodeURIComponent(id)}`, 'api-juegos');
}

function existeUsuario(id) {
  return consultar(`${URL_API_USUARIOS}/usuarios/${encodeURIComponent(id)}`, 'api-usuarios');
}

// Valida el cuerpo de POST/PUT. Devuelve un mensaje de error o null si todo está bien
function validarResena({ juegoId, usuarioId, calificacion, comentario }) {
  const idValido = x => Number.isInteger(x) && x > 0;
  if (!idValido(juegoId) || !idValido(usuarioId)) {
    return 'juegoId y usuarioId son obligatorios y deben ser enteros positivos';
  }
  if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
    return 'La calificacion debe ser un entero entre 1 y 5';
  }
  if (comentario !== undefined && (typeof comentario !== 'string' || comentario.length > 500)) {
    return 'El comentario debe ser texto de máximo 500 caracteres';
  }
  return null;
}

// Valida que existan juego y usuario. Devuelve { status, error } o null si ambos existen
async function validarRelaciones(juegoId, usuarioId) {
  const juegoValido = await existeJuego(juegoId);
  if (juegoValido === null) return { status: 503, error: 'No se pudo consultar api-juegos (servicio no disponible)' };
  if (!juegoValido) return { status: 404, error: `No existe un juego con id ${juegoId} en api-juegos` };

  const usuarioValido = await existeUsuario(usuarioId);
  if (usuarioValido === null) return { status: 503, error: 'No se pudo consultar api-usuarios (servicio no disponible)' };
  if (!usuarioValido) return { status: 404, error: `No existe un usuario con id ${usuarioId} en api-usuarios` };

  return null;
}
// ─────────────────────────────────────────────────────────────────

app.get('/resenas', (req, res) => {
  res.json(resenas);
});

app.get('/resenas/:id', (req, res) => {
  const id = parsearId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'El id debe ser un entero positivo' });
  const resena = resenas.find(r => r.id === id);
  if (!resena) return res.status(404).json({ error: `No se encontró la reseña con id ${id}` });
  res.json(resena);
});

// POST valida las dos relaciones ANTES de crear la reseña
app.post('/resenas', exigirApiKey, async (req, res) => {
  const body = req.body || {};
  const { juegoId, usuarioId, calificacion, comentario } = body;

  const errorValidacion = validarResena(body);
  if (errorValidacion) return res.status(400).json({ error: errorValidacion });

  if (resenas.length >= MAX_REGISTROS) {
    return res.status(507).json({ error: `Almacenamiento lleno: máximo ${MAX_REGISTROS} registros` });
  }

  // Aquí ocurre la "conexión" entre microservicios
  const fallo = await validarRelaciones(juegoId, usuarioId);
  if (fallo) return res.status(fallo.status).json({ error: fallo.error });

  // Se repite el chequeo: otras peticiones pudieron llenar el tope durante el await
  if (resenas.length >= MAX_REGISTROS) {
    return res.status(507).json({ error: `Almacenamiento lleno: máximo ${MAX_REGISTROS} registros` });
  }

  const nuevaResena = {
    id: nextId++,
    juegoId,
    usuarioId,
    calificacion,
    comentario: comentario || '',
    fecha: new Date().toISOString().split('T')[0],
  };
  resenas.push(nuevaResena);
  res.status(201).json(nuevaResena);
});

app.put('/resenas/:id', exigirApiKey, async (req, res) => {
  const id = parsearId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'El id debe ser un entero positivo' });
  const index = resenas.findIndex(r => r.id === id);
  if (index === -1) return res.status(404).json({ error: `No se encontró la reseña con id ${id}` });

  const body = req.body || {};
  const { juegoId, usuarioId, calificacion, comentario } = body;

  const errorValidacion = validarResena(body);
  if (errorValidacion) return res.status(400).json({ error: errorValidacion });

  const fallo = await validarRelaciones(juegoId, usuarioId);
  if (fallo) return res.status(fallo.status).json({ error: fallo.error });

  // Se busca de nuevo el índice: pudo cambiar mientras se esperaba a los otros servicios
  const indiceActual = resenas.findIndex(r => r.id === id);
  if (indiceActual === -1) return res.status(404).json({ error: `No se encontró la reseña con id ${id}` });

  resenas[indiceActual] = { id, juegoId, usuarioId, calificacion, comentario: comentario || '', fecha: resenas[indiceActual].fecha };
  res.json(resenas[indiceActual]);
});

app.delete('/resenas/:id', exigirApiKey, (req, res) => {
  const id = parsearId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'El id debe ser un entero positivo' });
  const index = resenas.findIndex(r => r.id === id);
  if (index === -1) return res.status(404).json({ error: `No se encontró la reseña con id ${id}` });
  const eliminada = resenas.splice(index, 1)[0];
  res.json({ mensaje: 'Registro eliminado', eliminado: eliminada });
});

// Manejador central de errores (debe ir después de las rutas)
app.use(manejarErrores);

app.listen(PORT, () => {
  console.log(`api-resenas corriendo en http://localhost:${PORT}`);
  console.log(`  → validando juegos en: ${URL_API_JUEGOS}`);
  console.log(`  → validando usuarios en: ${URL_API_USUARIOS}`);
});
