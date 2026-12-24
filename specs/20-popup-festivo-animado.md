# SPEC 20 — Variante festiva del popup de promoción

> **Status:** Aprobado
> **Depends on:** SPEC 13 (animaciones y `prefers-reduced-motion`), popup de promoción (`promoPopup`)
> **Date:** 2026-12-23
> **Objective:** Agregar al popup de promoción un diseño festivo, con fondo navy de marca y adornos animados que se encienden o apagan desde Tina.

## Por qué existe esta spec

- El usuario quiere un saludo de temporada parecido al modal de [altokelite.com](https://www.altokelite.com/): tarjeta azul con borde dorado, estrella arriba, título grande, firma, texto centrado, logos y un botón.
- El sitio ya tiene un popup de promoción (`PromoPopupReact`) con `campaign`, retardo y "no volver a mostrar". Un segundo modal competiría con él.
- Las animaciones son decorativas. El editor tiene que poder apagarlas sin quitar el diseño.

## Scope

**Entra:**

- **Campo `variant`** en `promoPopup`: `estandar` (el diseño de hoy) o `festivo`.
- **Campos del diseño festivo:** `subtitle` (línea bajo el título), `signature` (firma en negrita), `logo` y `logoAlt` (logo en blanco).
- **Campo `animations`:** enciende o apaga los adornos animados del diseño festivo.
- **Diseño festivo en `PromoPopupReact.tsx`:** degradado navy de marca, borde y estrella dorados, título y textos en blanco y centrados, botón `btn-primary`, botón de cerrar circular.
- **Adornos animados (solo CSS):** brillo pulsante de la estrella y destellos que caen detrás del contenido. Decorativos (`aria-hidden`).
- **Token de color dorado** en `tailwind.config.mjs` (`festive-gold`).
- **Contenido de Navidad 2026** en `src/content/promo-popup/` con `campaign: "navidad-2026"`.
- Actualización de `CLAUDE.md` (colección `promoPopup` y sección **Popup de promoción**).

**Fuera de alcance (para futuras specs):**

- Un control para que el visitante apague las animaciones de todo el sitio.
- Programar fechas de inicio y fin del popup.
- Más de un popup a la vez o uno distinto por página.
- Otras variantes temáticas (Año Nuevo, Fiestas Patrias) con colores propios: el festivo es uno solo, se cambia el texto.
- Nieve, guirnaldas o adornos en el resto del sitio, como el fondo de Altokelite.
- Animaciones con JavaScript o librerías (Lottie, canvas).

## Modelo de datos

### `tina/collections/promoPopup.ts`: campos nuevos

```ts
{
  name: "variant",
  label: "Diseño",
  type: "string",
  options: [
    { value: "estandar", label: "Estándar (fondo blanco con imagen)" },
    { value: "festivo", label: "Festivo (fondo azul, estrella y borde dorado)" },
  ],
  description: "Vacío: estándar.",
},
{ name: "subtitle", label: "Subtítulo", type: "string", description: "Solo diseño festivo. Línea bajo el título, p. ej. 'les desea la familia de'." },
{ name: "signature", label: "Firma", type: "string", description: "Solo diseño festivo. En negrita bajo el subtítulo, p. ej. 'Medical Digital'." },
{ name: "logo", label: "Logo", type: "image", description: "Solo diseño festivo. SVG en blanco, en /uploads/promo/. Vacío: no se muestra." },
{ name: "logoAlt", label: "Texto alternativo del logo", type: "string" },
{
  name: "animations",
  label: "Animar los adornos",
  type: "boolean",
  description: "Solo diseño festivo. Hace brillar la estrella y caer destellos. Con 'reducir movimiento' del sistema quedan quietos.",
},
```

- En el diseño festivo, `image` e `imageAlt` no se usan.
- El orden en el panel queda: `enabled`, `campaign`, `delaySeconds`, `variant`, `animations`, `title`, `subtitle`, `signature`, `text`, `logo`, `logoAlt`, `image`, `imageAlt`, `buttonLabel`, `buttonUrl`.

### `tailwind.config.mjs`

```js
colors: {
  "festive-gold": { DEFAULT: "#F2C14E", light: "#F8DC94" },
},
keyframes: {
  "festive-glow": { /* escala y opacidad del halo de la estrella */ },
  "festive-fall": { /* translateY de -10% a 110% con opacidad */ },
},
animation: {
  "festive-glow": "festive-glow 2.4s ease-in-out infinite",
  "festive-fall": "festive-fall 6s linear infinite",
},
```

Los hex dorados son estimados del modal de referencia. Se confirman con diseño.

### Anatomía del diseño festivo

```
<dialog>  borde 3px festive-gold, rounded-2xl, max-w-[520px], degradado brand-secondary → brand-secondary-darkest
  [botón cerrar]  círculo blanco/10, ícono blanco, arriba a la derecha
  [capa de destellos]  12 puntos absolutos, aria-hidden, pointer-events-none, solo con animations
  [estrella]  PiStarFill dorado, h-12, halo animate-festive-glow con animations
  [title]  heading-h2, blanco, centrado
  [subtitle]  body-lg, blanco/85
  [signature]  heading-h4, blanco, font-semibold
  [text]  body-md, blanco/85, whitespace-pre-line, centrado
  [logo]  max-h-14, centrado
  [botón]  btn-primary, centrado
```

- El texto blanco sobre el navy es una excepción legítima de `CLAUDE.md`: bloque con fondo oscuro fijo.
- La estrella usa `PiStarFill` (Phosphor). El UI Kit pide la variante `Light`, pero una estrella de contorno fino no se lee como adorno; se anota como excepción.

### Contenido inicial (`src/content/promo-popup/index.json`)

```json
{
  "enabled": true,
  "campaign": "navidad-2026",
  "variant": "festivo",
  "animations": true,
  "title": "¡Feliz Navidad!",
  "subtitle": "les desea la familia de",
  "signature": "Medical Digital",
  "text": "Gracias por confiar en nosotros este año.\nQue esta Navidad les regale salud, paz y tiempo con sus seres queridos.",
  "buttonLabel": "Ver productos",
  "buttonUrl": "/productos"
}
```

El texto es un borrador. El cliente lo ajusta en Tina.

## Plan de implementación

Cada paso compila (`npm run build`) y se puede commitear por separado.

1. **Schema.** Agregar `variant`, `subtitle`, `signature`, `logo`, `logoAlt` y `animations` a `tina/collections/promoPopup.ts`, en el orden indicado. Sin cambios visibles: `variant` vacío dibuja el estándar.
2. **Tokens.** Agregar `festive-gold`, `festive-glow` y `festive-fall` a `tailwind.config.mjs`.
3. **Diseño festivo estático.** En `PromoPopupReact.tsx`, separar el contenido estándar en un subcomponente y crear el festivo con la anatomía de arriba, sin animaciones. Cada texto lleva su `tinaField`.
4. **Adornos animados.** Sumar el halo de la estrella y la capa de destellos, condicionados a `promo.animations`. Los destellos tienen posiciones y retardos fijos en un array (sin `Math.random`, para que el render sea estable).
5. **Movimiento reducido.** Comprobar que la regla global de `global.css` deja los destellos quietos. Si quedan visibles a mitad de caída, ocultar la capa con `motion-reduce:hidden`.
6. **Contenido.** Escribir el contenido de Navidad 2026 y subir el logo blanco a `public/uploads/promo/` si el usuario lo entrega.
7. **Documentación.** Actualizar `CLAUDE.md` y completar "Notas de implementación" y "QA realizada".

## Criterios de aceptación

- [ ] Con `variant` vacío o `estandar`, el popup se ve igual que antes de esta spec.
- [ ] Con `variant: "festivo"`, el popup tiene fondo degradado navy, borde dorado, estrella dorada y textos blancos centrados.
- [ ] En el diseño festivo no se dibuja `image` aunque tenga valor.
- [ ] Sin `subtitle`, `signature`, `logo` o botón, el bloque correspondiente no se dibuja y no queda un hueco.
- [ ] Con `animations: true`, la estrella brilla y caen destellos detrás del contenido.
- [ ] Con `animations: false`, no hay ningún elemento animado dentro del popup.
- [ ] Con `prefers-reduced-motion: reduce` y `animations: true`, nada se mueve.
- [ ] Los destellos no bloquean clics en el botón ni en cerrar.
- [ ] El botón de cerrar mide al menos 44×44 px y tiene `aria-label="Cerrar"`.
- [ ] Esc, el clic fuera y el botón cierran el popup y guardan `navidad-2026` en `localStorage["medical-digital-promo-dismissed"]`.
- [ ] Un visitante que cerró `promo-1` vuelve a ver el popup con `navidad-2026`.
- [ ] En un móvil de 360 px el popup cabe sin scroll horizontal y el texto no se corta.
- [ ] Todos los campos nuevos aparecen en Tina y se editan con vista previa en el editor.
- [ ] `npm run build`, `npm run typecheck` y `npm run check:standard` pasan sin errores ni warnings nuevos.

## Decisiones

- **Sí: definición rápida.** El usuario respondió las preguntas de alcance y pidió crear las dos specs de una vez, sin revisar sección por sección. El modelo de datos, el plan y los criterios no tuvieron confirmación explícita.
- **Sí: variante del popup existente.** Elección del usuario. Reutiliza `campaign`, el retardo y el "no volver a mostrar", y evita dos modales a la vez.
- **No: modal aparte.** Duplicaría la lógica del popup y podrían salir los dos.
- **Sí: interruptor de animaciones en Tina.** Elección del usuario ("activar o desactivar animaciones" lo decide el editor, no el visitante).
- **No: control de animaciones para el visitante.** Es accesibilidad de todo el sitio; `prefers-reduced-motion` ya lo cubre.
- **Sí: estilo de marca.** Confirmado por el usuario: navy `brand-secondary`, título blanco, borde y estrella dorados, botón rojo `btn-primary`.
- **No: botón naranja como en Altokelite.** No es un color de Medical Digital.
- **Sí: token `festive-gold`.** El dorado no existe en la paleta y los hex viven solo en `tailwind.config.mjs`.
- **Sí: animaciones solo en CSS.** Sin JavaScript extra ni librerías; se apagan con la regla global de movimiento reducido.
- **Sí: excepción a los 300 ms de la SPEC 13.** El brillo y los destellos son bucles decorativos, como el marquee de marcas (SPEC 10). Solo viven dentro del popup festivo.
- **Sí: posiciones fijas de los destellos.** `Math.random` daría un render distinto en cada montaje.
- **Sí: `PiStarFill`.** Excepción al estilo `Light` del UI Kit, porque el contorno no se lee como adorno.
- **No: imagen en el diseño festivo.** La referencia no la usa y competiría con la estrella y el texto.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Hoy es 23 de diciembre: sin deploy rápido el saludo llega tarde | La spec es chica (un schema, un componente y tokens). El contenido se puede pasar a un mensaje de Año Nuevo cambiando solo el texto y `campaign` |
| No hay logo en blanco de Medical Digital | El logo es opcional; sin él el bloque no se dibuja |
| Los destellos bajan el rendimiento en móviles lentos | 12 elementos con `transform` y `opacity`, que no fuerzan *layout*. El popup aparece tras el retardo, fuera de la medición de LCP |
| El dorado no cumple contraste como texto | El dorado solo se usa en el borde y la estrella, nunca para texto |
| El editor olvida volver a `estandar` en enero | El diseño festivo solo cambia el aspecto; el popup se apaga con `enabled` como siempre |

## Lo que **no** entra en esta spec

- Control de animaciones para el visitante.
- Fechas programadas del popup.
- Varios popups o uno por página.
- Otras variantes temáticas con colores propios.
- Adornos navideños en el resto del sitio.

Cada una, si llega, va en su propia spec.

## Notas de implementación

- **La CLI 4 de Tina no compila desde la ruta del repo.** La carpeta "Medical Digital" tiene un espacio y `@graphql-tools` toma el glob `tina/queries/**/*.{graphql,gql}` como texto GraphQL ("Cannot parse the unexpected character '/'"). Los builds de verificación se hicieron desde un enlace simbólico sin espacios: `npx tinacms dev --rootPath <enlace> -c "astro build"`. GitHub Actions y Amplify no tienen ese espacio.
- **`tina-lock.json` regenerado** en el paso 1 por el cambio de schema.
- **Los destellos son columnas.** Cada destello es una columna absoluta de alto completo con el punto arriba. `translateY(110%)` es relativo al propio elemento, así que la columna recorre todo el popup sin conocer su alto.
- **Paso 5.** `festive-fall` no tiene `fill-mode`: con la regla global de movimiento reducido, los destellos terminarían quietos y visibles en el borde de arriba. Se ocultan con `motion-reduce:hidden`. El halo de la estrella queda quieto y es aceptable.
- **`image` se conserva en el contenido.** El diseño festivo la ignora. Al volver a `estandar` en enero, la promo de Schiller sale como estaba.
- **Sin logo.** No hay un logo en blanco de Medical Digital; el campo queda vacío y el bloque no se dibuja.

## QA realizada

Build local (`astro build`, catálogo real de Woo) servido con `astro preview`, en Chrome:

- Popup festivo a los 5 s: borde dorado, degradado navy, estrella con halo, 12 destellos cayendo, textos blancos centrados, botón rojo y sin imagen.
- Botón de cerrar de 44×44 px con `aria-label="Cerrar"`.
- Esc cierra y guarda `navidad-2026` en `medical-digital-promo-dismissed`.
- Con `promo-1` guardado, el popup vuelve a salir.
- A 360 px de ancho (iframe), cabe sin scroll horizontal y el texto no se corta.
- La regla `motion-reduce:hidden` está en el CSS compilado.
- `npm run typecheck`: sin errores de código. Solo aparecen TS2688 por carpetas duplicadas `node_modules/@types/* 2`, ajenas a esta spec.

Pendiente, no se comprobó a mano:

- `variant: "estandar"` y `animations: false` en el navegador (el código del estándar no cambió de marcado).
- `prefers-reduced-motion` emulado en DevTools.
- Edición de los campos nuevos en `/admin`.
- `npm run check:standard` y `npm run build` completo contra TinaCloud.

