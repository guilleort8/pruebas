# Web de Barracu — instrucciones para Claude Code

Web estática del restaurante **Barracu** (Fuenlabrada, Madrid). Astro + Tailwind CSS + TypeScript, publicada con GitHub Pages mediante GitHub Actions. Todo el contenido está en español de España.

## Dónde está cada cosa

- **`src/data/` → todo el contenido editable** (nunca escribir precios, platos, horarios ni teléfonos a mano en las páginas):
  - `business.ts`: nombre, dirección, teléfono, email, WhatsApp, redes y **horario**.
  - `menu.ts`: **carta completa** (11 categorías, platos, precios, alérgenos), `formatPrice()`.
  - `reviews.ts`: reseñas de la portada.
  - `images.ts`: rutas y textos `alt` de todas las imágenes (`src/assets/img/`).
- `src/lib/openingHours.ts`: lógica pura de "Abierto ahora" (tests en `openingHours.test.ts`).
- `src/lib/schema.ts`: JSON-LD (Restaurant, Menu, MenuSection, BreadcrumbList) generado desde los datos.
- `src/lib/url.ts`: `url()` para enlaces internos (respeta `base`) y `canonicalUrl()` (siempre `https://barracu.es`).
- `src/lib/pdf.ts`: detecta si existe `public/carta-barracu.pdf`; si no existe, el botón de descarga se oculta.
- `src/layouts/BaseLayout.astro`: `<head>` con SEO, cabecera, pie y barra móvil.
- `src/pages/`: `index`, `carta`, `[categoria]` (genera las 11 categorías desde `menu.ts`), `contacto`, `404`.
- `scripts/verify-menu.ts`: comprueba platos y precios contra la carta acordada.
- `scripts/verify-dist.ts`: comprueba la web generada (titles, canonical, JSON-LD, enlaces rotos).
- `scripts/make-placeholders.mjs`: regenera las imágenes provisionales.
- `.github/workflows/deploy.yml`: publicación automática al subir cambios a `main`. Ahí están `SITE_URL`, `BASE_PATH` y `NOINDEX`.

## Reglas del proyecto

- URLs sin barra final (`/combos`, no `/combos/`). No cambiar las rutas existentes.
- Enlaces internos siempre con `url('/ruta')`; nada de rutas absolutas `/` escritas a mano.
- Canonical, JSON-LD y `robots.txt` usan siempre `https://barracu.es`.
- No inventar platos, precios, reseñas, horarios ni datos del negocio. Si falta algo, dejar un `TODO`.
- Sin scripts de terceros en la carga inicial. Fuentes autoalojadas (`@fontsource`).
- **Los alérgenos no se cambian sin confirmación expresa del usuario.**
- **No pasar la web al dominio barracu.es sin que el usuario lo pida** (pasos en el README).

## Flujo obligatorio para cualquier cambio

Ejemplos: "sube el precio de las bravas a 7,50", "el martes ahora abrimos", "añade un plato".

1. Hacer el cambio en el archivo de datos correspondiente de `src/data/`.
2. Si cambia la carta, actualizar también las cifras esperadas (`EXPECTED` y `EXPECTED_TOTAL`) de `scripts/verify-menu.ts`. Si cambia el horario, revisar los tests de `src/lib/openingHours.test.ts`.
3. Ejecutar y dejar en verde:
   - `npm run build`
   - `npx vitest run`
   - `npm run verify:menu`
   - `npm run verify:dist` (con el mismo `BASE_PATH` usado en el build, si se usó)
   - `npx astro check`
4. Hacer commit con un mensaje claro en español y subirlo a `main`.
5. Seguir la publicación hasta que termine (`gh run watch` o las herramientas de GitHub Actions disponibles) y confirmar al usuario **en una línea** que el cambio ya está en la web, con el enlace.

Para probar en local igual que en producción:
`SITE_URL=https://guilleort8.github.io BASE_PATH=/pruebas NOINDEX=true npm run build && BASE_PATH=/pruebas npm run verify:dist`

## Trato con el usuario

- El usuario **no sabe usar Git ni GitHub**: nunca pedirle que ejecute comandos. Encargarse de commits, subidas y publicación.
- Si algo falla, arreglarlo y explicarlo en lenguaje sencillo, sin tecnicismos.
- Si hace falta que haga algo él (por ejemplo, pulsar un botón en GitHub), explicarlo paso a paso.
- Si un cambio sale mal, volver a la versión anterior con `git revert`, volver a publicar y avisar.
