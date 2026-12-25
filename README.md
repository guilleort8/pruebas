# Web de Barracu

Nueva web del restaurante **Barracu** (Fuenlabrada, Madrid).

## 1. Dónde está

- **Web publicada (dirección de pruebas):** https://guilleort8.github.io/pruebas/
- **Repositorio:** https://github.com/guilleort8/pruebas
- La dirección definitiva será **https://barracu.es** (todavía apunta a la web antigua; ver el punto 4).

La web se vuelve a publicar sola cada vez que se sube un cambio a la rama principal (`main`).

## 2. Cómo pedir cambios

No hace falta saber programar. Abre **Claude Code** en esta carpeta y escribe lo que quieres cambiar con palabras normales. Por ejemplo:

- «Sube el precio de las patatas bravas a 7,50 €.»
- «A partir de ahora abrimos también los martes, de 8:30 a medianoche.»
- «Añade a Raciones un plato nuevo: Ensaladilla rusa, 9 €, lleva huevo y pescado.»
- «Quita el Sándwich vegetal de la carta.»

Claude Code hace el cambio, comprueba que todo sigue funcionando, lo publica y te confirma cuándo está en la web.

- **Menú del día**: di «menú de mañana: de primero…, de segundo…». Se guarda en `src/data/menu-del-dia.json` y aparece solo el día que toca.
- **Festivos y vacaciones**: di qué días cerráis o cambiáis el horario y la web lo avisará sola (se guardan en `specialDays`, en `src/data/business.ts`).
- **Platos nuevos**: cada plato lleva su foto en el plato blanco común; si no hay foto, se dibuja (`npm run platos`).

## 3. Cómo cambiar las fotos y el PDF de la carta

- **Fotos:** envía a Claude Code la foto del plato, hecha desde arriba y con luz, y dile de qué plato es. Se recorta, se pone en el mismo plato blanco que las demás y sustituye a la anterior.
- **Logo:** igual: envía el archivo del logo a Claude Code y pide «pon este logo en la cabecera».
- **PDF de la carta:** deja el archivo con el nombre `carta-barracu.pdf` en la carpeta `public/` y dile «he subido el PDF de la carta, publícalo». El botón «Descargar la carta (PDF)» aparece solo cuando el archivo existe.

## 4. Pasar la web a barracu.es

**No hacerlo hasta que la web esté aprobada.** Cuando llegue el momento, dile a Claude Code: «pasa la web a barracu.es». Los pasos que seguirá son:

1. En `.github/workflows/deploy.yml`, cambiar `SITE_URL` a `https://barracu.es`, `BASE_PATH` a `/` y `NOINDEX` a `false`, y añadir el archivo `public/CNAME` con el texto `barracu.es`.
2. Configurar `barracu.es` como dominio personalizado en GitHub Pages y activar HTTPS.
3. Darte los datos exactos que hay que poner en el panel de Hostinger (Dominios → barracu.es → DNS / Nameservers → Registros DNS):
   - Cuatro registros **A** para `@` (barracu.es): `185.199.108.153`, `185.199.109.153`, `185.199.110.153` y `185.199.111.153` (borrando el registro A antiguo de Hostinger y, si los hay, los AAAA).
   - Un registro **CNAME** para `www` que apunte a `guilleort8.github.io`.
4. Antes de quitar la web antigua, decidir qué pasa con su verificación de Google Search Console: es una etiqueta `google-site-verification` de su portada que la nueva no lleva. Saber de quién es esa cuenta y, si se quiere conservar, copiarla en `BaseLayout.astro`. Después, enviar `sitemap-index.xml` (el antiguo era `/sitemap.xml`).
   - **Hacerlo un martes (cerrado).** La web antigua obliga a los navegadores a exigir el candado: hasta que GitHub emita el suyo (de minutos a unas horas), quien ya la visitó, también con el QR, puede ver un error de seguridad. No borrar la antigua hasta ver el candado en la nueva.
5. Comprobar cuándo se ha propagado el cambio, que el candado (HTTPS) funciona y que `www.barracu.es` lleva a `barracu.es`.

## 5. Pendiente (TODO)

- **Aviso legal** (antes de pasar a barracu.es): titular, NIF, domicilio y correo. Conviene que un profesional confirme el texto y si hace falta página de privacidad.
- Festivos y vacaciones del restaurante.
- Confirmar si la tortilla de patatas por encargo lleva huevo: el bocadillo de tortilla sí lo declara.
- Confirmar los alérgenos de morcilla, bravas, oreja, lacón, chopitos y cazón: no coinciden entre platos parecidos.

- [ ] **Fotos que faltan** (ahora se ve su dibujo): sepia, boquerones fritos, gambón, patatas alioli, morcilla, nuggets, revuelto de morcilla, queso curado, bocadillo de beicon, tostajo matrimonio y hamburguesa Junior.
- [x] **Logo:** el de la web anterior, pasado a vectorial (`src/lib/logo.ts`).
- [x] **PDF de la carta** (`public/carta-barracu.pdf`): es la carta de mayo. Si cambian los precios hay que sustituirlo.
- [ ] **Validar los alérgenos antes de pasar a barracu.es:** el usuario revisa a mano los de la web actual de barracu.es, plato por plato, y los pasa; entonces se cambian en `src/data/menu.ts`. No darlos por buenos hasta entonces.
- [ ] **Número de WhatsApp** (si se quiere mostrar el botón).
- [ ] Cuando esté aprobada, **pasar la web a barracu.es** (punto 4).

### Más adelante: automatización (sin empezar)

- [ ] **Coordinador:** recibe los avisos del dueño y se encarga de los horarios, de publicar y cambiar el menú del día en la web y de los cambios de la carta.
- [ ] **Google Maps:** cada cambio de horario de la web (también festivos y días sueltos) hay que ponerlo igual en la ficha de Google Maps.
- [ ] **Reseñas:** el coordinador coordina también la tarea mensual de reseñas e informe que ya existe en la cuenta de Claude del usuario. No crear otra igual.
- [ ] **Bot de Telegram:** recibe el menú del día (texto o audio) y permite cambiar precios, ocultar platos y crear platos nuevos con foto, categoría y precio. Se lo pasa al coordinador.
- [ ] **Instagram:** historia con el menú del día a una hora programada, con la plantilla de Canva que pasará el usuario.
- [ ] **Panel de edición** para el usuario y el dueño: decidir si sigue haciendo falta con el bot.

---

<details>
<summary>Detalles técnicos (para quien programe)</summary>

Astro (salida estática) + Tailwind CSS + TypeScript. Todo el contenido editable está en `src/data/`.

```bash
npm install
npm run dev          # ver la web en local
npm run build        # generar la web en dist/
npx vitest run       # tests del horario ("Abierto ahora")
npm run verify:menu  # comprueba platos y precios de la carta
npm run verify:dist  # comprueba la web generada (SEO, JSON-LD, enlaces)
npx astro check      # comprobación de tipos
```

Más información en `CLAUDE.md`.
</details>
