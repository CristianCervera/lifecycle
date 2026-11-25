# Lifecycle

App web (**escritorio y móvil, instalable como PWA**) para registrar el **Método de la Ovulación Billings**, en **español e inglés**.
React 19 · Vite · TypeScript · Tailwind CSS 4 · TanStack Query · React Router · i18next · Motion · **Vitest** + Testing Library.

API: [`lifecycle-back`](https://github.com/CristianCervera/lifecycle-back).

## Puesta en marcha

```bash
# 1) API (otra terminal)
cd ../lifecycle-back && npm install && cp .env.example .env && npm run db:seed && npm run dev

# 2) Front
npm install
npm run dev        # http://localhost:5173  (proxy /api → http://localhost:4000)
```

Entra con la admin del seed (`admin@lifecycle.app` / `ChangeMe123!` por defecto), invita a una usuaria y abre el enlace que aparece en la consola del backend.

| Script | |
| --- | --- |
| `npm run dev` | Desarrollo |
| `npm test` / `npm run test:watch` | Tests con Vitest |
| `npm run build` | Typecheck + build de producción (con service worker) |

## Despliegue

Se despliega en Render junto con la API mediante el Blueprint [`render.yaml` de lifecycle-back](https://github.com/CristianCervera/lifecycle-back/blob/main/render.yaml): sitio estático con `npm ci && npm run build`, carpeta `dist`, y un *rewrite* de `/api/*` hacia la API para trabajar en el mismo origen. Los pasos están en el README de `lifecycle-back`.

`VITE_API_URL` es `/api` por defecto; solo cámbialo si sirves la API en otro dominio (entonces la API necesita `COOKIE_SAMESITE=none`).

## Pantallas

**Usuaria**
- **Hoy** – anillo del ciclo con un segmento-sello por día, día del ciclo, fase (seco / posible fertilidad / fértil / infértil), Pico y cuenta 1-2-3, observación de hoy, últimos 7 días, comentarios de la instructora y promedios.
- **Registrar** – sangrado, sensación, aspecto, Pico, relación y notas, con vista previa del sello; navegación entre días.
- **Gráfica** – cada ciclo como fila de sellos (estilo gráfica Billings clásica); toca un día para editarlo.
- **Aprender** – guía breve del método y leyenda de sellos.
- **Ajustes** – perfil, idioma, tema claro/oscuro/sistema, contraseña.

**Administradora**
- **Panel** – métricas, buscador, filtros por estado e invitación de usuarias (envía correo).
- **Ficha de usuaria** – sus gráficas, comentarios (generales o sobre un día concreto), reenviar invitación, desactivar o eliminar.

**Acceso** – login, completar registro desde la invitación, recuperar contraseña.

## Estructura

```
src/
  auth/         sesión (access token en memoria + refresh por cookie) y guards por rol
  components/   ui/, layout/ (barra lateral en escritorio, barra inferior en móvil), chart/ (sellos, anillo, gráfica)
  hooks/        queries de TanStack Query, tema, errores traducidos
  i18n/         en.ts / es.ts (el tipado obliga a que ambos idiomas tengan las mismas claves)
  pages/        auth/, user/, admin/
  __tests__/    tests con Vitest
```

> Herramienta educativa: no sustituye a una instructora cualificada ni al consejo médico.
