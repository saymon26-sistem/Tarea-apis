// index.js
const express = require('express');
const app = express();

// Middleware: le dice a Express que lea el cuerpo de las peticiones como JSON
app.use(express.json());

// CORS: permite que un cliente HTML/JS externo (bono: cliente que consume las APIs) consuma este servicio
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

// ─── DATOS DE EJEMPLO ────────────────────────────────────────────
// Dominio: videojuegos
let juegos = [
  { id: 1, titulo: 'The Legend of Zelda: Breath of the Wild', genero: 'Aventura', año: 2017, plataforma: 'Nintendo Switch', disponible: true },
  { id: 2, titulo: 'God of War', genero: 'Accion', año: 2018, plataforma: 'PlayStation 4', disponible: false },
  { id: 3, titulo: 'Elden Ring', genero: 'RPG', año: 2022, plataforma: 'PC', disponible: true },
];

// Contador para asignar IDs a nuevos registros
let nextId = 4;
// ─────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;

// GET /juegos
// Devuelve la lista completa
app.get('/juegos', (req, res) => {
  res.json(juegos);
});

// GET /juegos/:id
// :id es un parámetro dinámico en la URL
app.get('/juegos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const juego = juegos.find(j => j.id === id);

  if (!juego) {
    return res.status(404).json({ error: `No se encontró el juego con id ${id}` });
  }

  res.json(juego);
});

// POST /juegos
// El cuerpo de la petición (req.body) debe ser un JSON con los campos del nuevo registro
app.post('/juegos', (req, res) => {
  const { titulo, genero, año, plataforma, disponible } = req.body;

  // Validación mínima: los campos obligatorios deben existir
  if (!titulo || !genero) {
    return res.status(400).json({ error: 'Los campos titulo y genero son obligatorios' });
  }

  const nuevoJuego = {
    id: nextId++,
    titulo,
    genero,
    año: año || null,
    plataforma: plataforma || null,
    disponible: disponible !== undefined ? disponible : true,
  };

  juegos.push(nuevoJuego);

  // 201 = Created
  res.status(201).json(nuevoJuego);
});

// PUT /juegos/:id
// Reemplaza completamente el registro con los datos enviados en el body
app.put('/juegos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = juegos.findIndex(j => j.id === id);

  if (index === -1) {
    return res.status(404).json({ error: `No se encontró el juego con id ${id}` });
  }

  const { titulo, genero, año, plataforma, disponible } = req.body;

  if (!titulo || !genero) {
    return res.status(400).json({ error: 'Los campos titulo y genero son obligatorios' });
  }

  // Conserva el id original, reemplaza el resto
  juegos[index] = { id, titulo, genero, año, plataforma, disponible };

  res.json(juegos[index]);
});

// DELETE /juegos/:id
app.delete('/juegos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = juegos.findIndex(j => j.id === id);

  if (index === -1) {
    return res.status(404).json({ error: `No se encontró el juego con id ${id}` });
  }

  const eliminado = juegos.splice(index, 1)[0];

  // 200 con el objeto eliminado para confirmar qué se borró
  res.json({ mensaje: 'Registro eliminado', eliminado });
});

app.listen(PORT, () => {
  console.log(`API corriendo en http://localhost:${PORT}`);
});
