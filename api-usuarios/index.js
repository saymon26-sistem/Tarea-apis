// api-usuarios/index.js
// Microservicio independiente: SOLO conoce sobre "usuarios"
const express = require('express');
const { MAX_REGISTROS, cors, exigirApiKey, limitador, parsearId, manejarErrores } = require('./seguridad');
const app = express();

// CORS: solo los orígenes de CORS_ORIGINS pueden consumir este servicio
app.use(cors);

// Límite de peticiones por IP
app.use(limitador);

app.use(express.json({ limit: '10kb' }));

let usuarios = [
  { id: 1, nombre: 'Simon Hurtado', email: 'simon@example.com', fechaRegistro: '2024-01-10' },
  { id: 2, nombre: 'Laura Gomez', email: 'laura@example.com', fechaRegistro: '2024-03-22' },
];
let nextId = 3;

const PORT = process.env.PORT || 3001;

app.get('/usuarios', (req, res) => {
  res.json(usuarios);
});

app.get('/usuarios/:id', (req, res) => {
  const id = parsearId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'El id debe ser un entero positivo' });
  const usuario = usuarios.find(u => u.id === id);
  if (!usuario) return res.status(404).json({ error: `No se encontró el usuario con id ${id}` });
  res.json(usuario);
});

app.post('/usuarios', exigirApiKey, (req, res) => {
  const { nombre, email } = req.body || {};
  if (usuarios.length >= MAX_REGISTROS) {
    return res.status(507).json({ error: `Almacenamiento lleno: máximo ${MAX_REGISTROS} registros` });
  }
  if (!nombre || !email) {
    return res.status(400).json({ error: 'Los campos nombre y email son obligatorios' });
  }
  const nuevoUsuario = {
    id: nextId++,
    nombre,
    email,
    fechaRegistro: new Date().toISOString().split('T')[0],
  };
  usuarios.push(nuevoUsuario);
  res.status(201).json(nuevoUsuario);
});

app.put('/usuarios/:id', exigirApiKey, (req, res) => {
  const id = parsearId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'El id debe ser un entero positivo' });
  const index = usuarios.findIndex(u => u.id === id);
  if (index === -1) return res.status(404).json({ error: `No se encontró el usuario con id ${id}` });

  const { nombre, email, fechaRegistro } = req.body || {};
  if (!nombre || !email) {
    return res.status(400).json({ error: 'Los campos nombre y email son obligatorios' });
  }
  usuarios[index] = { id, nombre, email, fechaRegistro: fechaRegistro || usuarios[index].fechaRegistro };
  res.json(usuarios[index]);
});

app.delete('/usuarios/:id', exigirApiKey, (req, res) => {
  const id = parsearId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'El id debe ser un entero positivo' });
  const index = usuarios.findIndex(u => u.id === id);
  if (index === -1) return res.status(404).json({ error: `No se encontró el usuario con id ${id}` });
  const eliminado = usuarios.splice(index, 1)[0];
  res.json({ mensaje: 'Registro eliminado', eliminado });
});

// Manejador central de errores (debe ir después de las rutas)
app.use(manejarErrores);

app.listen(PORT, () => {
  console.log(`api-usuarios corriendo en http://localhost:${PORT}`);
});
