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

## Seguridad: configurar `.env` y API key

`POST`, `PUT` y `DELETE` exigen el header `x-api-key`; los `GET` son públicos.
Si `API_KEY` no está definida o tiene menos de 16 caracteres, esas rutas responden `503` (falla cerrado).

1. Crea un archivo `.env` en la raíz del proyecto (junto a `docker-compose.yml`; Docker Compose lo lee
   y no se sube a git) con este contenido, reemplazando `CAMBIAME` por una clave aleatoria tuya:

   ```
   API_KEY=CAMBIAME
   CORS_ORIGINS=http://localhost:5500,http://127.0.0.1:5500
   ```

   `CAMBIAME` es intencionalmente corta: si la dejas tal cual, las escrituras responden `503`.
   Genera una clave segura con:

   ```
   node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
   ```

   Si falta `API_KEY`, `docker compose up` falla al arrancar con un mensaje claro.
   Sin Docker, define `API_KEY` y `CORS_ORIGINS` como variables de entorno de cada servicio.
2. `CORS_ORIGINS` lista los orígenes del cliente web permitidos (separados por coma).
3. Los puertos solo se publican en `127.0.0.1`. Límites: 100 peticiones/min por IP (`429`),
   cuerpo máx. 10kb (`413`), máx. 1000 registros por servicio (`507`).

En Postman: pestaña Headers → `x-api-key` = tu clave. En fetch:

```js
fetch('http://localhost:3000/juegos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': 'tu-clave' },
  body: JSON.stringify({ titulo: 'Hades', genero: 'Roguelike' }),
});
```

> Si el cliente web es público, la clave quedaría visible en el navegador: úsala solo en entornos de práctica.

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
