# SPEC 19 — Medición con GTM, GA4 y Píxel de Meta

> **Status:** Aprobado
> **Depends on:** SPEC 13 (banner de cookies), SPEC 14 (GA4 con consentimiento e indexación), SPEC 11 (envío de formularios)
> **Date:** 2026-12-23
> **Objective:** Cargar Google Tag Manager con el consentimiento del usuario y enviarle los eventos de WhatsApp, llamadas, formularios, descargas y productos vistos, para medirlos en GA4 y en el Píxel de Meta.

## Por qué existe esta spec

- El cliente pidió medir el tráfico total, los canales de origen (Instagram, Facebook, LinkedIn, TikTok y Google), el tiempo en página y los productos más visitados.
- También pidió el Píxel de Meta y estos eventos: clics en WhatsApp y en llamadas, envíos de los formularios de contacto y cotización, y descargas de fichas técnicas.
- Hoy `Analytics.astro` carga `gtag.js` directo con `global.analytics.ga4Id`, que está vacío. No hay eventos ni Píxel.
- El usuario tiene acceso a GTM y a GA4. Con GTM, GA4 y el Píxel se configuran en la consola sin desplegar el sitio.
- El cliente cierra el acceso cuando confirme que entran los datos. La guía de configuración de esta spec queda como referencia para después.

## Scope

**Entra:**

- **GTM reemplaza a `gtag.js`.** `Analytics.astro` carga el contenedor `GTM-XXXXXXX` en lugar de `gtag.js`. GA4 y el Píxel se configuran dentro de GTM.
- **Campo `global.analytics.gtmId`** en Tina. Vacío, no se carga nada. Se quita `ga4Id`, que pasa a configurarse en GTM.
- **Categoría de cookies `marketing`** en el banner y en el modal de cookies, para el Píxel de Meta. La clave de consentimiento pasa a `:v2`.
- **Consentimiento hacia GTM.** GTM se carga solo si `analitica` o `marketing` están aceptadas. El estado viaja al `dataLayer` y por Consent Mode.
- **Vistas de página virtuales** con view transitions, como en la SPEC 14.
- **Eventos al `dataLayer`:** `whatsapp_click`, `phone_click`, `generate_lead`, `file_download` y `view_item`.
- **Atributos `data-track-download`** en los enlaces de la ficha técnica y del catálogo PDF.
- **Borrado de cookies** de Google y de Meta al retirar el consentimiento.
- **Política de privacidad:** mención a Google Tag Manager, al Píxel de Meta y a la categoría de marketing.
- **Guía de configuración** de GTM, GA4 y Meta en esta spec, con dónde se obtiene cada ID.
- Actualización de `CLAUDE.md` (sección **Indexación y analítica** y colección `global`).

**Fuera de alcance (para futuras specs):**

- Conversions API (CAPI) de Meta desde el servidor.
- Etiquetas de LinkedIn Insight y de TikTok Pixel. Con GTM se agregan después sin desplegar.
- Search Console y redirecciones 301 (siguen fuera, como en la SPEC 14).
- Medición en staging o en los previews de PR.
- Embudos, audiencias y paneles de Looker Studio.
- El ID del Píxel de Meta: el usuario todavía no lo tiene. La etiqueta queda documentada en la guía para crearla cuando llegue.

## Modelo de datos

### `tina/collections/global.ts`: `analytics`

```ts
{
  type: "object",
  name: "analytics",
  label: "Analítica",
  fields: [
    {
      name: "gtmId",
      label: "ID del contenedor de Google Tag Manager",
      description: "Formato GTM-XXXXXXX. Vacío, no se carga GTM. GA4 y el Píxel de Meta se configuran dentro de GTM.",
      type: "string",
    },
  ],
}
```

`src/content/global/index.json` cambia `"analytics": { "ga4Id": "" }` por `"analytics": { "gtmId": "" }`. Hoy `ga4Id` está vacío, así que no se pierde ningún dato.

`src/utils/ga4.ts` pasa a `src/utils/gtm.ts` con `resolveGtmId()`. Un valor que no cumpla `/^GTM-[A-Z0-9]{4,}$/` se trata como vacío y el build avisa una sola vez.

### `src/utils/consent.ts`

```ts
export const CONSENT_KEY = "medical-digital-cookie-consent:v2";
export const CONSENT_EVENT = "cookie-consent-change";
export type ConsentCategory = "funcional" | "analitica" | "marketing";
export function readConsent(): Record<string, boolean> | null;
export function hasConsent(category: ConsentCategory): boolean;
```

- Una elección guardada con la clave `:v1` no se lee: el banner vuelve a salir una vez.
- El evento `cookie-consent-change` suma `marketing` a su `detail`.

### `src/content/cookie-consent/`: categoría nueva

```json
{
  "key": "marketing",
  "name": "Marketing",
  "description": "Nos permiten medir nuestras campañas en redes sociales, como Facebook e Instagram, y mostrarte anuncios relevantes. Las usa el Píxel de Meta.",
  "alwaysActive": false
}
```

### `dataLayer`

Todo lo que el sitio envía a GTM. GTM decide qué etiqueta dispara con cada uno.

| Evento | Cuándo | Parámetros |
|---|---|---|
| `consent_update` | Al cargar GTM y al cambiar la elección | `consent_analitica`, `consent_marketing` (`"granted"` o `"denied"`) |
| `virtual_page_view` | Al cargar y en cada `astro:page-load`, sin repetir la URL | `page_location`, `page_title` |
| `whatsapp_click` | Clic en un enlace a `wa.me` o `api.whatsapp.com` | `link_url`, `placement` |
| `phone_click` | Clic en un enlace `tel:` | `link_url`, `placement` |
| `generate_lead` | Respuesta exitosa de `send-email.php` | `form_name` (`contacto`, `cotizacion` o `servicio-tecnico`) |
| `file_download` | Clic en un enlace con `data-track-download` | `file_type` (`ficha-tecnica` o `catalogo`), `file_name`, `link_url` |
| `view_item` | Al abrir `/productos/<slug>` | `ecommerce.items[0]`: `item_id`, `item_name`, `item_brand`, `item_category` |

- `placement` sale del atributo `data-track-placement` más cercano al enlace (`header`, `footer`, `boton-flotante`, `ficha`, `contacto`…). Sin atributo, vale `contenido`.
- Antes de cada `view_item` se empuja `{ ecommerce: null }`, como pide GA4.
- Además del `dataLayer`, el script llama a Consent Mode: `gtag("consent", "default", …)` con todo en `denied` antes de cargar GTM, y `gtag("consent", "update", …)` con la elección. `analytics_storage` sigue a `analitica`. `ad_storage`, `ad_user_data` y `ad_personalization` siguen a `marketing`.

### `src/utils/tracking.ts` (nuevo)

```ts
export function track(event: string, params?: Record<string, unknown>): void;
```

Empuja al `dataLayer` solo si GTM está cargado. La usan `useFormSubmission` y el script de `Analytics.astro`.

## Plan de implementación

Cada paso compila (`npm run build`) y se puede commitear por separado.

1. **Consentimiento v2.** En `src/utils/consent.ts`, cambiar la clave a `:v2`, sumar `marketing` al tipo y al `detail` del evento. Agregar la categoría a `src/content/cookie-consent/`. Comprobar que el modal de cookies dibuja el cuarto interruptor sin tocar `CookieConsentReact.tsx` (las categorías vienen de Tina).
2. **Schema.** Cambiar `ga4Id` por `gtmId` en `tina/collections/global.ts` y en `src/content/global/index.json`. Renombrar `src/utils/ga4.ts` a `src/utils/gtm.ts` con el patrón nuevo.
3. **Carga de GTM.** Reescribir `Analytics.astro`: meta `gtm-id`, Consent Mode por defecto en `denied`, carga de `gtm.js` cuando `analitica` o `marketing` están aceptadas, `consent_update` al cargar y al recibir `cookie-consent-change`. Mantener el apagado fuera de producción (`SITE_INDEXABLE`).
4. **Vista de página virtual.** Mover el `page_view` manual de la SPEC 14 a `virtual_page_view`, con la misma deduplicación por URL.
5. **Borrado de cookies.** Al retirar `analitica`, borrar `_ga`, `_ga_*` y `_gcl_*`. Al retirar `marketing`, borrar `_fbp` y `_fbc`. Mismo recorrido por dominios que hoy.
6. **`tracking.ts`.** Crear `track()`. En `useFormSubmission`, llamar `track("generate_lead", { form_name: formType })` cuando `result.success`.
7. **Clics delegados.** En el script de `Analytics.astro`, un solo listener en `document` para `whatsapp_click`, `phone_click` y `file_download`. Sumar `data-track-placement` en el header, el footer, el panel ☰, el botón flotante, la ficha y las páginas de contacto y servicio técnico.
8. **Descargas.** Agregar `data-track-download="ficha-tecnica"` a los dos enlaces de `extras.datasheetUrl` en `src/pages/productos/[slug].astro`, y `data-track-download="catalogo"` a los enlaces del catálogo en `ProductsMegaMenu.tsx`, `SiteMenu.tsx` y `FooterReact.tsx`.
9. **`view_item`.** En `src/pages/productos/[slug].astro`, emitir un `<script type="application/json" id="track-item">` con los datos del producto. El script de `Analytics.astro` lo lee en cada `astro:page-load`.
10. **Política de privacidad.** En `src/content/legal/`, ampliar la sección "4. Cookies y analítica" con GTM, el Píxel de Meta y la categoría de marketing.
11. **Documentación.** Actualizar `CLAUDE.md` y completar "Notas de implementación" y "QA realizada".
12. **Configuración en las consolas.** Seguir la guía de abajo con el usuario, en su Chrome, después del deploy a producción. Publicar la versión del contenedor y avisar al cliente.

## Guía de configuración

### 1. Obtener los IDs

| ID | Dónde se obtiene | Dónde va |
|---|---|---|
| Contenedor de GTM (`GTM-XXXXXXX`) | [tagmanager.google.com](https://tagmanager.google.com) → cuenta → contenedor web de `medicaldigitalperu.com`. El ID está arriba a la derecha, junto a "Workspace Changes". Si no hay contenedor: "Crear cuenta" → plataforma "Web". | Tina → Configuración global → Analítica |
| Medición de GA4 (`G-XXXXXXXXXX`) | [analytics.google.com](https://analytics.google.com) → Administrar (engranaje) → Recopilación y modificación de datos → Flujos de datos → flujo web → "ID de medición". Si no hay flujo: "Agregar flujo" → Web → `https://medicaldigitalperu.com`. | Solo en GTM (variable `GA4 - ID`) |
| Píxel de Meta (número de 15 a 16 dígitos) | [business.facebook.com](https://business.facebook.com) → Administrador de eventos → Orígenes de datos → el píxel → "Configuración". | Solo en GTM (variable `Meta - Pixel ID`) |

### 2. Ajustes del flujo web de GA4

En Flujos de datos → flujo web → Medición mejorada (engranaje):

- **Apagar** "Cambios de página basados en eventos del historial del navegador": el sitio envía `virtual_page_view`.
- **Apagar** "Descargas de archivos": el sitio envía `file_download` con `file_type`.
- Dejar encendidos desplazamientos, clics salientes y búsqueda en el sitio.

### 3. Variables en GTM

Variables → Variables definidas por el usuario → Nueva:

| Nombre | Tipo | Valor |
|---|---|---|
| `GA4 - ID` | Constante | `G-XXXXXXXXXX` |
| `Meta - Pixel ID` | Constante | ID del píxel (cuando llegue) |
| `DLV - consent_analitica` | Variable de capa de datos | `consent_analitica` |
| `DLV - consent_marketing` | Variable de capa de datos | `consent_marketing` |
| `DLV - page_location`, `DLV - page_title` | Variable de capa de datos | igual al nombre |
| `DLV - placement`, `DLV - link_url` | Variable de capa de datos | igual al nombre |
| `DLV - form_name` | Variable de capa de datos | `form_name` |
| `DLV - file_type`, `DLV - file_name` | Variable de capa de datos | igual al nombre |

### 4. Activadores en GTM

Todos de tipo "Evento personalizado":

| Nombre | Evento | Condición |
|---|---|---|
| `CE - virtual_page_view (analítica)` | `virtual_page_view` | `DLV - consent_analitica` es igual a `granted` |
| `CE - virtual_page_view (marketing)` | `virtual_page_view` | `DLV - consent_marketing` es igual a `granted` |
| `CE - lead/whatsapp/phone (analítica)` | regex `^(generate_lead\|whatsapp_click\|phone_click)$` | `consent_analitica` = `granted` |
| `CE - file_download (analítica)` | `file_download` | `consent_analitica` = `granted` |
| `CE - view_item (analítica)` | `view_item` | `consent_analitica` = `granted` |
| `CE - lead/whatsapp/phone (marketing)` | mismo regex | `consent_marketing` = `granted` |
| `CE - view_item (marketing)` | `view_item` | `consent_marketing` = `granted` |

### 5. Etiquetas de GA4

- **`GA4 - Etiqueta de Google`.** Tipo "Etiqueta de Google", ID `{{GA4 - ID}}`. Parámetro de configuración `send_page_view` = `false`. Activador `CE - virtual_page_view (analítica)`, no "All Pages": así no carga antes del consentimiento.
- **`GA4 - page_view`.** Tipo "Evento de Google Analytics: GA4", nombre `page_view`, parámetros `page_location` = `{{DLV - page_location}}` y `page_title` = `{{DLV - page_title}}`. Activador `CE - virtual_page_view (analítica)`.
- **`GA4 - Eventos`.** Nombre del evento `{{Event}}`, parámetros `form_name`, `placement`, `link_url`. Activador `CE - lead/whatsapp/phone (analítica)`.
- **`GA4 - file_download`.** Nombre `file_download`, parámetros `file_type`, `file_name`, `link_url`. Activador `CE - file_download (analítica)`.
- **`GA4 - view_item`.** Nombre `view_item`, "Enviar datos de comercio electrónico" con fuente "Capa de datos". Activador `CE - view_item (analítica)`.

### 6. Etiquetas de Meta (cuando llegue el ID)

- Plantillas → Galería de plantillas de la comunidad → "Facebook Pixel" (de `facebookarchive`) → Agregar.
- **`Meta - PageView`.** Pixel ID `{{Meta - Pixel ID}}`, evento `PageView`. Activador `CE - virtual_page_view (marketing)`.
- **`Meta - Lead`.** Evento `Lead`. Activador `CE - lead/whatsapp/phone (marketing)` con la condición extra `Event` = `generate_lead`.
- **`Meta - Contact`.** Evento `Contact`. Mismo activador con `Event` coincide con `whatsapp_click|phone_click`.
- **`Meta - ViewContent`.** Evento `ViewContent`, `content_name` desde la capa de datos. Activador `CE - view_item (marketing)`.

### 7. GA4: eventos clave y dimensiones

- Administrar → Pantalla de datos → Eventos: marcar como **evento clave** `generate_lead`, `whatsapp_click` y `phone_click`. Aparecen 24 h después del primer envío; se pueden crear a mano antes con "Crear evento clave".
- Administrar → Definiciones personalizadas → Crear dimensión personalizada (ámbito "Evento"): `form_name`, `placement` y `file_type`.

### 8. Canales de origen

- GA4 clasifica solo el tráfico de Google, Facebook, Instagram, LinkedIn y TikTok en "Social orgánico" o "Búsqueda orgánica" (Informes → Adquisición → Adquisición de tráfico).
- Para separar cada red, los enlaces de las bios y de los posts llevan UTM:

```
https://medicaldigitalperu.com/?utm_source=instagram&utm_medium=social&utm_campaign=bio
https://medicaldigitalperu.com/?utm_source=facebook&utm_medium=social&utm_campaign=bio
https://medicaldigitalperu.com/?utm_source=linkedin&utm_medium=social&utm_campaign=bio
https://medicaldigitalperu.com/?utm_source=tiktok&utm_medium=social&utm_campaign=bio
```

### 9. Dónde ver cada pedido del cliente

| Pedido | Informe de GA4 |
|---|---|
| Tráfico total | Informes → Resumen de informes (usuarios y sesiones) |
| Canales de origen | Adquisición → Adquisición de tráfico, por "Fuente / medio de la sesión" |
| Tiempo en página | Interacción → Páginas y pantallas, columna "Tiempo de interacción medio" |
| Productos más visitados | Monetización → Compras de comercio electrónico, columna "Artículos vistos" (`view_item`); también Páginas y pantallas filtrando `/productos/` |
| WhatsApp, llamadas y formularios | Interacción → Eventos (`whatsapp_click`, `phone_click`, `generate_lead`) |
| Descargas de fichas | Interacción → Eventos → `file_download`, por `file_type` |

### 10. Prueba y publicación

- En GTM, "Vista previa" con la URL de producción. Aceptar "Aceptar todo" en el banner y recorrer: Home, una ficha, descarga de ficha técnica, WhatsApp, teléfono y un envío de contacto.
- En GA4, Administrar → DebugView, comprobar que llega cada evento una sola vez.
- En GTM, "Enviar" → nombre de versión `Medición inicial` → "Publicar".
- En Meta, Administrador de eventos → "Probar eventos" (cuando exista el píxel).

## Criterios de aceptación

**Carga y consentimiento**

- [ ] Con `gtmId` vacío, ninguna página pide nada a `googletagmanager.com`, `google-analytics.com` ni `facebook.net`.
- [ ] Con un ID válido y sin consentimiento guardado, ninguna página pide nada a esos dominios.
- [ ] Al aceptar solo "Analítica", `gtm.js` se carga sin recargar y el `dataLayer` trae `consent_update` con `consent_analitica: "granted"` y `consent_marketing: "denied"`.
- [ ] Al aceptar solo "Marketing", `gtm.js` se carga y el `dataLayer` trae `consent_marketing: "granted"`.
- [ ] Al retirar ambas, el `dataLayer` recibe `consent_update` con las dos en `denied` y desaparecen las cookies `_ga`, `_ga_*`, `_gcl_*`, `_fbp` y `_fbc`.
- [ ] Un visitante con una elección guardada en `:v1` vuelve a ver el banner.
- [ ] El modal de cookies muestra la categoría "Marketing" con su interruptor.
- [ ] Con un ID válido en un build no indexable, `gtm.js` no se carga.
- [ ] Un ID con formato inválido (`G-123`, `UA-1`) no carga nada y el build avisa.

**Eventos** (con "Aceptar todo", revisados en `window.dataLayer`)

- [ ] Cada navegación entre páginas empuja un solo `virtual_page_view`, con view transitions y en `/productos`.
- [ ] Un clic en el botón flotante de WhatsApp empuja `whatsapp_click` con `placement: "boton-flotante"`.
- [ ] Un clic en el teléfono del footer empuja `phone_click` con `placement: "footer"`.
- [ ] Un envío exitoso de contacto, cotización y servicio técnico empuja `generate_lead` con su `form_name`. Un envío con error no lo empuja.
- [ ] Un clic en "Ficha técnica" empuja `file_download` con `file_type: "ficha-tecnica"`.
- [ ] Un clic en el catálogo PDF empuja `file_download` con `file_type: "catalogo"`.
- [ ] Abrir una ficha de producto empuja `{ ecommerce: null }` y después `view_item` con el nombre, la marca y la categoría.

**Consolas**

- [ ] GTM tiene publicada la versión `Medición inicial`.
- [ ] DebugView de GA4 muestra `page_view`, `view_item`, `whatsapp_click`, `phone_click`, `generate_lead` y `file_download` desde producción.
- [ ] `generate_lead`, `whatsapp_click` y `phone_click` están marcados como eventos clave.

**General**

- [ ] `/politicas-de-privacidad` menciona GTM, el Píxel de Meta y la categoría de marketing.
- [ ] El campo "ID del contenedor de Google Tag Manager" aparece en Tina dentro de "Analítica".
- [ ] `npm run build`, `npm run typecheck` y `npm run check:standard` pasan sin errores ni warnings nuevos.

## Decisiones

- **Sí: definición rápida.** El usuario respondió las preguntas de alcance y pidió crear las dos specs de una vez, sin revisar sección por sección. El modelo de datos, el plan y los criterios no tuvieron confirmación explícita.
- **Sí: GTM manda todo.** Elección del usuario. GA4, el Píxel y las etiquetas futuras se cambian sin desplegar.
- **No: mantener `gtag.js` y sumar `fbq` en el código.** Cada cambio de medición pediría un deploy.
- **Sí: quitar `ga4Id` de Tina.** Con GTM, el ID de GA4 vive en una variable del contenedor. Dos lugares para lo mismo confunden. Hoy está vacío.
- **No: campo del Píxel en Tina.** Vive en GTM, como el de GA4.
- **Sí: categoría `marketing` y clave `:v2`.** Elección del usuario. El Píxel es publicidad y el banner tiene que decirlo. Todos vuelven a elegir una vez.
- **No: meter el Píxel en `analitica`.** El banner prometería algo distinto de lo que hace.
- **Sí: GTM solo con `analitica` o `marketing` aceptadas.** Mantiene la promesa de la SPEC 14: sin consentimiento no se pide nada a Google.
- **Sí: Consent Mode además del `dataLayer`.** La etiqueta de Google respeta `analytics_storage` por su cuenta. Si un activador queda mal configurado en GTM, GA4 igual no escribe cookies sin consentimiento.
- **No: cargar GTM siempre con Consent Mode en `denied`.** Envía pings a Google antes de cualquier elección.
- **Sí: `virtual_page_view` propio.** El sitio usa `ClientRouter` y la medición de historial de GA4 se apaga en la guía para no duplicar.
- **Sí: `view_item` con `items`.** Da el informe de "artículos vistos" de GA4 sin depender de filtrar URLs.
- **Sí: listener delegado para clics.** Cubre todos los enlaces `wa.me` y `tel:` actuales y futuros sin tocar cada componente.
- **Sí: `data-track-download` en lugar de detectar `.pdf`.** Las URLs de las fichas técnicas no siempre terminan en `.pdf` y así se distingue la ficha del catálogo.
- **Sí: el catálogo PDF cuenta como descarga.** El usuario confirmó la lista de eventos con esa pregunta abierta; se incluye con `file_type: "catalogo"` para separarlo.
- **Sí: `generate_lead` solo con respuesta exitosa.** Un envío fallido no es un contacto.
- **Sí: guía en la spec y configuración con el usuario en su Chrome.** Elección del usuario.
- **Sí: UTMs para separar redes.** GA4 agrupa las redes en "Social orgánico"; con UTM se ve cada una por "Fuente".
- **No: medir staging.** Ensucia los datos, igual que en la SPEC 14.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| El Píxel no llega antes de publicar | El sitio ya envía todo al `dataLayer` y pide el consentimiento de marketing. Crear las etiquetas de Meta en GTM no necesita deploy |
| Una etiqueta de GTM sin la condición de consentimiento dispara sin permiso | Consent Mode en `denied` hasta la elección y GTM solo se carga con alguna categoría aceptada. La guía pone la condición en cada activador |
| `page_view` duplicado | Medición de historial apagada en GA4 y deduplicación por URL. Se comprueba en DebugView |
| `file_download` duplicado por la medición mejorada | La guía apaga "Descargas de archivos" |
| Staging no tiene PHP y `generate_lead` no se puede probar ahí | Se prueba en producción con la vista previa de GTM |
| El cambio a `:v2` muestra el banner a todos | Es intencional y pasa una sola vez |
| El cliente cierra el acceso antes de verificar | Se le avisa solo después de comprobar DebugView |
| `gtm.js` baja Lighthouse | Solo se carga tras el consentimiento; Lighthouse mide una primera visita sin él |

## Lo que **no** entra en esta spec

- Conversions API de Meta.
- LinkedIn Insight y TikTok Pixel.
- Search Console y redirecciones 301.
- Medición en staging y previews.
- Audiencias, embudos y Looker Studio.

Cada una, si llega, va en su propia spec.

## Notas de implementación

- **`tracking.ts`** exporta, además de `track()`, `markGtmLoaded()`, `isGtmLoaded()` y `pushToDataLayer()`. El estado "GTM cargado" vive en `window.medicalDigitalGtmLoaded` y no en el módulo: `Analytics.astro` y las islas de React se empaquetan por separado y no siempre comparten la misma instancia del módulo. `pushToDataLayer()` hace falta para `{ ecommerce: null }`, que no lleva `event`.
- **Consent Mode por defecto** se fija justo antes de pedir `gtm.js`, no al cargar cada página. Sin consentimiento no se toca el `dataLayer`.
- **Sin consentimiento, nada.** Con las dos categorías retiradas, GTM sigue cargado hasta la siguiente recarga completa (no se puede descargar), pero `virtual_page_view` y `view_item` dejan de empujarse. Los clics y `generate_lead` se siguen empujando y los descartan las condiciones de los activadores de GTM y Consent Mode en `denied`.
- **`view_item` va junto al `virtual_page_view`** y comparte su deduplicación por URL. Si el usuario acepta estando en una ficha, se envían los dos en ese momento.
- **`item_id`** es el SKU de Woo y, si no tiene, el ID numérico del producto. `item_category` es la primera categoría (la especialidad que muestra la ficha).
- **Placements**: `header`, `footer`, `menu` (panel ☰), `boton-flotante`, `ficha` (el artículo y la barra fija de mobile), `contacto` y `servicio-tecnico`. El `QuoteModal` queda en `contenido`.
- **El listener de clics va en captura**, así cuenta aunque un componente detenga la propagación.
- **`npm run build`** necesita las credenciales de TinaCloud. En local se verificó con `npm run build:local`.
- **`npm run typecheck`** ya fallaba antes de esta spec por carpetas duplicadas `* 2` en `node_modules/@types` (copias de macOS), no por el código. Sin ellas (`types: []`), `tsc` pasa sin errores.
- **El aviso de JavaScript de `check:standard`** (156 KB gzip en `index.html`) también sale en `staging`: no lo trae esta spec.
- **Fuera del plan:** se actualizó `CookieConsentReact.tsx` solo para sumar `marketing` al `detail` del evento. El interruptor sale de Tina, como pedía el paso 1.
- **La fecha de actualización** de la política de privacidad (`updatedAt`) sigue vacía, como antes.

## QA realizada

Build local (`build:local`) con un ID de prueba `GTM-TESTQA1` que no se commitea, servido con `astro preview` y revisado en Chrome sobre `window.dataLayer`:

- [x] Con `gtmId` vacío, el HTML no trae `gtm-id` ni pide nada a `googletagmanager.com`.
- [x] Con ID válido y sin consentimiento: sale el banner, no hay `dataLayer` y no se pide nada a Google.
- [x] El modal de cookies muestra Necesaria, Funcional, Analítica y Marketing.
- [x] Solo "Analítica": se inyecta `gtm.js?id=GTM-TESTQA1`; el `dataLayer` trae `consent default` en `denied`, `gtm.js`, `consent update` (`analytics_storage: granted`, anuncios en `denied`), `consent_update` (`granted`/`denied`) y un `virtual_page_view`.
- [x] Solo "Marketing": `consent_update` con `consent_marketing: "granted"`; se conserva `_fbp` y se borra `_ga`.
- [x] Retirar ambas: `consent update` y `consent_update` en `denied`, y se borran `_ga`, `_ga_ABC`, `_gcl_au`, `_fbp` y `_fbc`.
- [x] Una elección guardada en `:v1` vuelve a mostrar el banner y no carga GTM.
- [x] Navegar de la Home a una ficha con view transitions: un `virtual_page_view` por URL, después `{ ecommerce: null }` y `view_item` con `item_id`, `item_name`, `item_brand` e `item_category`.
- [x] `/productos` (sin view transitions): un solo `virtual_page_view`.
- [x] Botón flotante de WhatsApp: `whatsapp_click` con `placement: "boton-flotante"`.
- [x] Teléfono del footer: `phone_click` con `placement: "footer"`.
- [x] "Ficha técnica": `file_download` con `file_type: "ficha-tecnica"` y `file_name`.
- [x] ID inválido (`G-123`): el build avisa una vez y no emite `gtm-id`.
- [x] ID válido en un build no indexable (`SITE_URL=https://staging.example.com`): no emite `gtm-id`.
- [x] `check:standard`: 0 errores; los 6 avisos ya estaban en `staging`.

Pendiente:

- [ ] Catálogo PDF: `global.catalog` no tiene archivo, así que los enlaces no se dibujan. Probar `file_download` con `file_type: "catalogo"` cuando se suba el PDF.
- [ ] `generate_lead`: necesita el PHP de producción. Probarlo en producción con la vista previa de GTM (el código lo empuja solo con `result.success`).
- [ ] Criterios de **Consolas** (paso 12), después del deploy a producción.
