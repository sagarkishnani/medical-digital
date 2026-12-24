import type { Collection } from "tinacms";

export const promoPopupCollection: Collection = {
  name: "promoPopup",
  label: "Popup de promoción",
  path: "src/content/promo-popup",
  format: "json",
  ui: { allowedActions: { create: false, delete: false }, router: () => "/" },
  fields: [
    {
      name: "enabled",
      label: "Mostrar el popup",
      type: "boolean",
      description: "Se aplica en el próximo deploy. Aparece en todo el sitio, una vez por visitante.",
    },
    {
      name: "campaign",
      label: "Identificador de la promoción",
      type: "string",
      description:
        "Quien cerró el popup no lo vuelve a ver mientras este valor no cambie. Cámbialo (p. ej. 'navidad-2026') para mostrar una promoción nueva a todos.",
    },
    {
      name: "delaySeconds",
      label: "Segundos antes de aparecer",
      type: "number",
      description: "Vacío: 5 segundos.",
    },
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
    {
      name: "animations",
      label: "Animar los adornos",
      type: "boolean",
      description: "Solo diseño festivo. Hace brillar la estrella y caer destellos. Con 'reducir movimiento' del sistema quedan quietos.",
    },
    { name: "title", label: "Título", type: "string" },
    {
      name: "subtitle",
      label: "Subtítulo",
      type: "string",
      description: "Solo diseño festivo. Línea bajo el título, p. ej. 'les desea la familia de'.",
    },
    {
      name: "signature",
      label: "Firma",
      type: "string",
      description: "Solo diseño festivo. En negrita bajo el subtítulo, p. ej. 'Medical Digital'.",
    },
    { name: "text", label: "Texto", type: "string", ui: { component: "textarea" } },
    {
      name: "logo",
      label: "Logo",
      type: "image",
      description: "Solo diseño festivo. SVG en blanco, en /uploads/promo/. Vacío: no se muestra.",
    },
    { name: "logoAlt", label: "Texto alternativo del logo", type: "string" },
    {
      name: "image",
      label: "Imagen",
      type: "image",
      description: "Solo diseño estándar. Opcional. WebP, máximo 1440 px de ancho y menos de 300 KB, en /uploads/promo/.",
    },
    { name: "imageAlt", label: "Texto alternativo de la imagen", type: "string" },
    { name: "buttonLabel", label: "Texto del botón", type: "string", description: "Vacío: no se muestra el botón." },
    { name: "buttonUrl", label: "Enlace del botón", type: "string" },
  ],
};
