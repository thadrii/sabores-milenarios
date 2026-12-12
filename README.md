# Sabores Milenarios — Sistema Integral de Restaurante

Aplicación web full-stack en tiempo real para la gestión gastronómica de **Sabores Milenarios** (cocina peruana contemporánea): carta digital por QR, pedidos con pago anticipado, cocina digital (KDS), salón/mozos, administración completa y agente de inteligencia artificial con gateway multi-key.

---

## 1. Requisitos

- **Node.js** 20+ (probado con v24.12) y **npm** 10+.
- Cuenta gratuita en **Neon** (PostgreSQL).
- Cuenta gratuita en **Render** (para despliegue público).
- Opcional: API keys de **OpenAI**, **Groq** o **Google Gemini** (si no se configuran, el agente opera en **Modo Demostración** claramente identificado).
- Opcional: Credenciales de **Culqi** (si no se configuran, opera el **Proveedor de Pagos Simulado**).

## 2. Instalación

```bash
git clone <tu-repositorio>
cd el-buen-sabor-node
npm install
npm --prefix client install
```

## 3. Configuración de variables

Copia `.env.example` a `.env` y completa los valores:

```bash
cp .env.example .env
```

Variables principales:
- `PORT`: Puerto del servidor (por defecto `3000`).
- `NODE_ENV`: `development` o `production`.
- `TZ`: `America/Lima`.
- `DATABASE_URL` y `DIRECT_URL`: Cadenas de conexión PostgreSQL de Neon.
- `JWT_SECRET`: Secreto robusto (obligatorio en producción, mínimo 24 caracteres).
- `IA_PROVIDER`: `openai` | `groq` | `gemini` | `demo`.
- `OPENAI_API_KEYS` / `GROQ_API_KEYS` / `GEMINI_API_KEYS`: Una o múltiples claves separadas por coma para rotación automática y fallback ante límites `429`.
- `PAYMENT_PROVIDER`: `demo` | `culqi`.
- `ALLOW_DEMO_SEED`: `true` si deseas cargar usuarios de demostración al iniciar en Render.

## 4. Inicialización de PostgreSQL (Neon)

1. Crea un proyecto gratuito en [neon.tech](https://neon.tech).
2. Copia la **Connection string (Pooled)** en `DATABASE_URL` y la **Direct connection** en `DIRECT_URL` dentro de `.env`.

## 5. Migraciones / Esquema Prisma

```bash
npm run db:generate
npm run db:push
```

*(Para entornos con historial de migraciones: `npx prisma migrate deploy`)*

## 6. Carga de datos iniciales (Seed)

```bash
npm run db:seed
```

El proceso es idempotente: crea categorías, 12 platos peruanos, 12 mesas (`MESA-01` a `MESA-12`), la Carta del Día publicada para hoy (`America/Lima`), promociones (`BIENVENIDA10`, `SABORES5`) y pedidos/reseñas de muestra sin duplicar registros existentes.

## 7. Ejecución local

- **Desarrollo (Backend + Vite HMR en paralelo):**
  ```bash
  npm run dev
  # En otra terminal:
  npm run client:dev
  ```
- **Modo integrado (Backend sirviendo React compilado):**
  ```bash
  npm run build
  npm start
  ```

## 8. Construcción de React

```bash
npm run build
```

Genera el bundle optimizado en `client/dist`, el cual es servido directamente por Express en el mismo dominio junto con `/api/*`, `/auth/*` y Socket.IO.

## 9. Despliegue en Render

El repositorio incluye `render.yaml` listo para Blueprint o creación manual de **Web Service (Free)**:
- **Build Command:** `npm install && npm run db:generate && npm run build`
- **Start Command:** `npm run db:push && npm run db:seed && npm start`
- **Health Check Path:** `/api/health`

## 10. Configuración de Neon en Render

En el panel de Render → **Environment**, agrega `DATABASE_URL` y `DIRECT_URL` de Neon. Ambos tienen `sslmode=require`.

## 11. Configuración de IA (Gateway Multi-API-Key)

El archivo `services/ia/gateway.js` soporta:
- **OpenAI Responses API** (`OPENAI_API_KEYS`) como proveedor principal.
- **Rotación automática** entre múltiples keys del mismo proveedor si aparece un límite `429` o error `5xx`.
- **Fallback automático** a **Groq** (`GROQ_API_KEYS`) o **Google Gemini** (`GEMINI_API_KEYS`).
- **Modo Demostración** si no hay keys configuradas o todos los proveedores fallan (nunca interrumpe la app).

## 12. Configuración de Pagos

- Por defecto `PAYMENT_PROVIDER=demo` activa `DemoPaymentProvider`, que identifica explícitamente en la interfaz y en la base de datos (`esSimulado: true`, `estadoPago: SIMULADO`) que no hay cargo real.
- Para producción en Perú con **Culqi (Tarjeta / Yape)**, configura `PAYMENT_PROVIDER=culqi`, `CULQI_PUBLIC_KEY`, `CULQI_SECRET_KEY` y `CULQI_WEBHOOK_SECRET`.

## 13. Usuarios de demostración

Disponibles cuando `NODE_ENV !== 'production'` o `ALLOW_DEMO_SEED=true` (contraseña: `12345`):
- **Administrador:** `admin@saboresmilenarios.pe`
- **Chef:** `chef@saboresmilenarios.pe`
- **Mozo:** `mozo@saboresmilenarios.pe`
- **Cliente (QR):** Acceso directo sin registro en `/mesa/MESA-01` .. `/mesa/MESA-12`.

> **Importante:** En una instalación pública real, cambia las contraseñas desde el Panel Administrativo y desactiva `ALLOW_DEMO_SEED=false`.

---

## Pruebas automatizadas

```bash
npm test
```
