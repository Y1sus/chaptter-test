# Chaptter Micro-SaaS — Reto técnico

Motor de un Micro-SaaS con registro de usuarios, autenticación JWT, panel de control, integración real con Stripe (test mode) y desbloqueo de funciones premium vía webhook.

## Stack

- **Backend**: FastAPI + SQLAlchemy 2.0 (async) + asyncpg + Stripe SDK
- **Frontend**: React 18 + Vite + TypeScript + TailwindCSS + React Router
- **DB**: PostgreSQL 16
- **Infra**: Docker Compose (3 servicios: `db`, `backend`, `frontend` en red interna `chaptter-net`)

## Estructura

```
chaptter-test/
├── compose.yml              # Orquesta los 3 servicios
├── .env.example             # Plantilla de variables
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py          # Entrypoint + lifespan (crea tablas al arrancar)
│       ├── config.py        # Settings con pydantic-settings
│       ├── database.py      # Engine async + sesión
│       ├── models.py        # User (1) ──── (N) UserLog
│       ├── schemas.py       # Pydantic v2
│       ├── security.py      # JWT (HS256) + bcrypt
│       ├── deps.py          # get_current_user, require_premium
│       └── routers/
│           ├── auth.py      # /api/auth/register, /api/auth/login
│           ├── users.py     # /api/me, /api/tasks/{basic,premium}, /api/logs
│           └── payments.py  # /api/stripe/create-checkout-session, /api/stripe/webhook
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── api/client.ts            # Axios + interceptor JWT
        ├── context/AuthContext.tsx  # Estado global de auth
        ├── components/Navbar.tsx
        └── pages/
            ├── Pricing.tsx          # Landing + botón de pago
            ├── Login.tsx / Register.tsx
            ├── Dashboard.tsx        # Estado Free/Premium + tareas + actividad
            ├── PaymentSuccess.tsx   # Polling tras volver de Stripe
            └── PaymentCancel.tsx
```

## Modelo de datos

| Tabla        | Campos                                                                  |
| ------------ | ----------------------------------------------------------------------- |
| `users`      | `id`, `email` (unique), `hashed_password`, `is_premium`, `created_at`   |
| `user_logs`  | `id`, `user_id` (FK→users, ON DELETE CASCADE), `action`, `message`, `created_at` |

Relación 1:N expresada con `relationship(back_populates=...)`. Cada acción del usuario (tarea básica, tarea premium, upgrade) genera un registro en `user_logs`.

## Endpoints de la API

| Método | Ruta                                  | Auth     | Descripción                                       |
| ------ | ------------------------------------- | -------- | ------------------------------------------------- |
| POST   | `/api/auth/register`                  | -        | Crea usuario (email + password)                   |
| POST   | `/api/auth/login`                     | -        | Devuelve JWT                                      |
| GET    | `/api/me`                             | JWT      | Datos del usuario autenticado                     |
| GET    | `/api/tasks/basic`                    | JWT      | Tarea pública (cualquier usuario logueado)        |
| GET    | `/api/tasks/premium`                  | JWT + 🔒 | **Solo Premium** (403 si `is_premium=False`)      |
| GET    | `/api/logs`                           | JWT      | Últimos 20 registros de actividad del usuario     |
| POST   | `/api/stripe/create-checkout-session` | JWT      | Crea sesión de Stripe Checkout y devuelve la URL  |
| POST   | `/api/stripe/webhook`                 | Stripe   | Recibe `checkout.session.completed` y marca Premium |
| GET    | `/health`                             | -        | Healthcheck                                       |

Documentación interactiva (Swagger): `http://localhost:8000/docs`.

## Cómo levantar el proyecto

### 1. Requisitos

- Docker + Docker Compose v2
- Cuenta de Stripe (modo test) — gratis: https://dashboard.stripe.com/register
- [Stripe CLI](https://docs.stripe.com/stripe-cli) instalado localmente (para reenviar el webhook a tu máquina en dev)

### 2. Configurar Stripe

1. Entra al [dashboard de Stripe](https://dashboard.stripe.com/test/apikeys) en **modo test**.
2. Copia tu **Secret key** (`sk_test_...`).
3. Crea un producto con un precio único: **Productos → Añadir producto** (nombre "Premium", precio "9.99 USD"). Copia el **Price ID** (`price_...`).
4. El **webhook secret** se obtiene en el siguiente paso al levantar la CLI.

### 3. Crear el archivo `.env`

```bash
cp .env.example .env
```

Edita `.env` y rellena:
- `STRIPE_SECRET_KEY` con tu `sk_test_...`
- `STRIPE_PRICE_ID` con tu `price_...`
- `JWT_SECRET` con una cadena aleatoria larga (ej. `openssl rand -hex 32`)
- `STRIPE_WEBHOOK_SECRET` lo dejaremos en placeholder y lo actualizamos en el paso 5.

### 4. Levantar el stack

```bash
docker compose up --build
```

Esto construye las imágenes y levanta los 3 servicios. La primera vez tarda 1-2 minutos (instala dependencias). Cuando veas:

- `chaptter-backend  | INFO:     Uvicorn running on http://0.0.0.0:8000`
- `chaptter-frontend | VITE v5.x ready in ...`

ya puedes abrir:

- Frontend: http://localhost:5173
- API docs: http://localhost:8000/docs

> Las tablas se crean automáticamente al arrancar el backend (vía `Base.metadata.create_all` en el `lifespan` de FastAPI). No hace falta correr migraciones.

### 5. Reenviar el webhook de Stripe a tu backend

En **otra terminal**, con el stack arriba:

```bash
stripe login          # solo la primera vez
stripe listen --forward-to localhost:8000/api/stripe/webhook
```

La CLI imprime una línea:

```
> Ready! Your webhook signing secret is whsec_xxxxxxxxxxxx
```

Copia ese `whsec_...` a tu `.env` como `STRIPE_WEBHOOK_SECRET` y reinicia el backend:

```bash
docker compose restart backend
```

> Mantén `stripe listen` corriendo durante toda la prueba — es lo que hace que el evento `checkout.session.completed` llegue a tu webhook local.

### 6. Probar el flujo end-to-end

1. Abre http://localhost:5173 → **Registrarse** con cualquier email + password (≥ 8 chars).
2. Te redirige al **Dashboard**, verás el badge "Free" arriba a la derecha.
3. Click en **Ver planes** → **Hacerme Premium** → te lleva a Stripe Checkout.
4. Usa la tarjeta de prueba: **`4242 4242 4242 4242`** · cualquier fecha futura · cualquier CVC · cualquier ZIP.
5. Stripe redirige a `/payment/success`. La página hace polling hasta que el webhook llega y `is_premium=True`. Al confirmarse, verás "¡Pago confirmado!".
6. Vuelve al **Dashboard**: ahora la **Tarea Premium** está habilitada y devuelve datos.
7. La pestaña **Actividad reciente** muestra los `user_logs` registrados (incluyendo el `upgrade_premium`).

## Decisiones técnicas

### Auth: JWT real (no header simulado)

El reto permite usar un `user_id` fijo en headers, pero implementé **JWT real** con bcrypt + python-jose. Justificación: el código resultante es prácticamente la misma cantidad de líneas y el flujo end-to-end (register → login → token → endpoints protegidos) es lo que cualquier evaluador querría ver en producción. Cualquier requerimiento de "premium" se resuelve con la dependencia `require_premium` que se añade al endpoint.

### Webhook de Stripe — cómo funciona

1. El frontend llama a `POST /api/stripe/create-checkout-session` con su JWT.
2. El backend crea una `Session` de Stripe pasando `client_reference_id=str(user.id)`. Esto es **lo crítico**: es la pista que le permite a Stripe devolvernos el ID del usuario sin que el frontend lo manipule.
3. El usuario completa el pago en la UI de Stripe.
4. Stripe envía un evento `checkout.session.completed` a `/api/stripe/webhook`.
5. El handler:
   - Verifica la firma con `STRIPE_WEBHOOK_SECRET` (rechaza con 400 si no coincide → previene falsificación).
   - Lee `client_reference_id`, busca al usuario y pone `is_premium=True`.
   - Inserta un `UserLog` con `action="upgrade_premium"`.
6. La página `/payment/success` hace polling a `/api/me` hasta detectar `is_premium=True`.

### Sin Alembic

Para una prueba de 48h, `Base.metadata.create_all` al arrancar es suficiente y mantiene el setup ligero. En producción real usaría Alembic.

### Seguridad implementada

- **Backend**:
  - Validación de password (8-128 chars, ≥1 letra y ≥1 número) y email (max 255, normalizado a lowercase) vía Pydantic
  - Rate limiting con `slowapi`: 5/min en `register`, 10/min en `login` (responde 429)
  - Security headers en todas las respuestas (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`)
  - CORS restringido al `FRONTEND_URL`, métodos y headers limitados
  - Verificación de firma del webhook de Stripe (rechaza con 400 si no coincide)
  - Passwords con bcrypt; JWT firmado HS256
- **Frontend**:
  - `trim` y `toLowerCase` del email antes de enviarlo
  - Validación cliente con regex (`/^(?=.*[A-Za-z])(?=.*\d).{8,128}$/`)
  - `maxLength` y `autoComplete` en todos los inputs
  - Timeout de 15s en axios; logout automático ante 401

## Variables de entorno

| Variable                  | Descripción                                     | Ejemplo                          |
| ------------------------- | ----------------------------------------------- | -------------------------------- |
| `POSTGRES_USER/PASSWORD/DB` | Credenciales de Postgres                      | `chaptter / changeme / chaptter` |
| `JWT_SECRET`              | Secreto para firmar JWT (≥ 32 chars)            | `openssl rand -hex 32`           |
| `JWT_EXPIRE_MINUTES`      | Expiración del token                            | `1440` (24h)                     |
| `STRIPE_SECRET_KEY`       | Secret key de Stripe (test mode)                | `sk_test_...`                    |
| `STRIPE_PRICE_ID`         | ID del precio del plan Premium                  | `price_...`                      |
| `STRIPE_WEBHOOK_SECRET`   | Secret del webhook (lo da `stripe listen`)      | `whsec_...`                      |
| `FRONTEND_URL`            | URL del frontend (CORS + redirects de Stripe)   | `http://localhost:5173`          |
| `VITE_API_URL`            | URL del backend visible desde el navegador      | `http://localhost:8000`          |

## Comandos útiles

```bash
# Ver logs del backend en vivo
docker compose logs -f backend

# Inspeccionar la base de datos
docker compose exec db psql -U chaptter -d chaptter -c "SELECT id, email, is_premium FROM users;"

# Reiniciar solo un servicio (útil tras cambiar .env)
docker compose restart backend

# Limpiar todo (incluido el volumen de Postgres → reset de datos)
docker compose down -v
```

## Troubleshooting

- **`is_premium` no cambia tras pagar** → Verifica que `stripe listen` esté corriendo y que `STRIPE_WEBHOOK_SECRET` en `.env` coincida con el que imprimió la CLI. Reinicia el backend tras cambiarlo.
- **CORS error en el navegador** → Comprueba que `FRONTEND_URL` en `.env` coincida con la URL exacta desde la que abres el frontend.
- **Backend no arranca: "connection refused" a Postgres** → El healthcheck debería evitarlo, pero si pasa, espera unos segundos y `docker compose restart backend`.
- **`bcrypt has no attribute __about__`** → Resuelto fijando `bcrypt==4.0.1` en `requirements.txt` (compatible con `passlib==1.7.4`).
