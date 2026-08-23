// api-resenas/index.js
// Microservicio "puente": conecta juegos con usuarios via HTTP
require('dotenv').config();
const express = require('express');
const app = express();

app.use(express.json());

// CORS: permite que un cliente HTML/JS externo (bono: cliente que consume las APIs) consuma este servicio
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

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
async function existeJuego(id) {
  try {
    const respuesta = await fetch(`${URL_API_JUEGOS}/juegos/${id}`);
    return respuesta.ok; // true si status 200-299, false si 404
  } catch (error) {
    console.error('Error consultando api-juegos:', error.message);
    return false;
  }
}

async function existeUsuario(id) {
  try {
    const respuesta = await fetch(`${URL_API_USUARIOS}/usuarios/${id}`);
    return respuesta.ok;
  } catch (error) {
    console.error('Error consultando api-usuarios:', error.message);
    return false;
  }
}
// ─────────────────────────────────────────────────────────────────

app.get('/resenas', (req, res) => {
  res.json(resenas);
});

app.get('/resenas/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const resena = resenas.find(r => r.id === id);
  if (!resena) return res.status(404).json({ error: `No se encontró la reseña con id ${id}` });
  res.json(resena);
});

// POST valida las dos relaciones ANTES de crear la reseña
app.post('/resenas', async (req, res) => {
  const { juegoId, usuarioId, calificacion, comentario } = req.body;

  if (!juegoId || !usuarioId || calificacion === undefined) {
    return res.status(400).json({ error: 'Los campos juegoId, usuarioId y calificacion son obligatorios' });
  }
  if (calificacion < 1 || calificacion > 5) {
    return res.status(400).json({ error: 'La calificacion debe estar entre 1 y 5' });
  }

  // Aquí ocurre la "conexión" entre microservicios
  const juegoValido = await existeJuego(juegoId);
  if (!juegoValido) {
    return res.status(404).json({ error: `No existe un juego con id ${juegoId} en api-juegos` });
  }

  const usuarioValido = await existeUsuario(usuarioId);
  if (!usuarioValido) {
    return res.status(404).json({ error: `No existe un usuario con id ${usuarioId} en api-usuarios` });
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

app.put('/resenas/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  const index = resenas.findIndex(r => r.id === id);
  if (index === -1) return res.status(404).json({ error: `No se encontró la reseña con id ${id}` });

  const { juegoId, usuarioId, calificacion, comentario } = req.body;
  if (!juegoId || !usuarioId || calificacion === undefined) {
    return res.status(400).json({ error: 'Los campos juegoId, usuarioId y calificacion son obligatorios' });
  }

  const juegoValido = await existeJuego(juegoId);
  if (!juegoValido) return res.status(404).json({ error: `No existe un juego con id ${juegoId} en api-juegos` });

  const usuarioValido = await existeUsuario(usuarioId);
  if (!usuarioValido) return res.status(404).json({ error: `No existe un usuario con id ${usuarioId} en api-usuarios` });

  resenas[index] = { id, juegoId, usuarioId, calificacion, comentario: comentario || '', fecha: resenas[index].fecha };
  res.json(resenas[index]);
});

app.delete('/resenas/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = resenas.findIndex(r => r.id === id);
  if (index === -1) return res.status(404).json({ error: `No se encontró la reseña con id ${id}` });
  const eliminada = resenas.splice(index, 1)[0];
  res.json({ mensaje: 'Registro eliminado', eliminado: eliminada });
});

app.listen(PORT, () => {
  console.log(`api-resenas corriendo en http://localhost:${PORT}`);
  console.log(`  → validando juegos en: ${URL_API_JUEGOS}`);
  console.log(`  → validando usuarios en: ${URL_API_USUARIOS}`);
});
