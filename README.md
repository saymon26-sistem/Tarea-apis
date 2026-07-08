# Taller 2 - API de Videojuegos con Microservicios

Proyecto de arquitectura de microservicios para el curso, usando Node.js + Express.
Consta de 3 servicios independientes conectados entre sí por HTTP.

## Servicios

| Servicio       | Puerto | Descripción                                              |
|----------------|--------|-----------------------------------------------------------|
| `api-juegos`   | 3000   | CRUD de videojuegos (titulo, genero, año, plataforma)     |
| `api-usuarios` | 3001   | CRUD de usuarios (nombre, email)                           |
| `api-resenas`  | 3002   | CRUD de reseñas. Valida `juegoId` y `usuarioId` consultando por HTTP a los otros dos servicios antes de crear/actualizar un registro |

## Arquitectura

`api-resenas` es el servicio "puente": cada reseña pertenece a un juego y a un usuario.
Antes de guardar una reseña, hace `fetch()` a `api-juegos` y `api-usuarios` para confirmar
que esos IDs existen. Si alguno no existe, responde `404`.

```
Cliente (Postman) → api-resenas → api-juegos    (valida juegoId)
                                → api-usuarios  (valida usuarioId)
```

## Cómo levantarlo

### Opción 1: Docker Compose (recomendado)

```bash
docker-compose up --build
```

Esto levanta los 3 servicios juntos, en la misma red de Docker.

### Opción 2: Local, sin Docker (3 terminales)

```bash
cd api-juegos && npm install && npm start
cd api-usuarios && npm install && npm start
cd api-resenas && npm install && npm start
```

En este caso, `api-resenas` necesita un archivo `.env` (ver `.env.example` en esa carpeta)
apuntando a `http://localhost:3000` y `http://localhost:3001`.

## Endpoints principales

- `GET /juegos` `/usuarios` `/resenas` → listar todos
- `GET /juegos/:id` `/usuarios/:id` `/resenas/:id` → obtener uno
- `POST` → crear
- `PUT /:id` → actualizar
- `DELETE /:id` → eliminar

## Pruebas

Colección de Postman disponible con ejemplos de cada endpoint, incluyendo un caso
de reseña válida (`201`) y una inválida con IDs inexistentes (`404`), para demostrar
la validación cruzada entre microservicios.

## Autor

Simon Hurtado - Hurtado Systems
Fundación Universitaria Los Libertadores
