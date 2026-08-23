// api-usuarios/index.js
// Microservicio independiente: SOLO conoce sobre "usuarios"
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
  const id = parseInt(req.params.id);
  const usuario = usuarios.find(u => u.id === id);
  if (!usuario) return res.status(404).json({ error: `No se encontró el usuario con id ${id}` });
  res.json(usuario);
});

app.post('/usuarios', (req, res) => {
  const { nombre, email } = req.body;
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

app.put('/usuarios/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = usuarios.findIndex(u => u.id === id);
  if (index === -1) return res.status(404).json({ error: `No se encontró el usuario con id ${id}` });

  const { nombre, email, fechaRegistro } = req.body;
  if (!nombre || !email) {
    return res.status(400).json({ error: 'Los campos nombre y email son obligatorios' });
  }
  usuarios[index] = { id, nombre, email, fechaRegistro: fechaRegistro || usuarios[index].fechaRegistro };
  res.json(usuarios[index]);
});

app.delete('/usuarios/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = usuarios.findIndex(u => u.id === id);
  if (index === -1) return res.status(404).json({ error: `No se encontró el usuario con id ${id}` });
  const eliminado = usuarios.splice(index, 1)[0];
  res.json({ mensaje: 'Registro eliminado', eliminado });
});

app.listen(PORT, () => {
  console.log(`api-usuarios corriendo en http://localhost:${PORT}`);
});
