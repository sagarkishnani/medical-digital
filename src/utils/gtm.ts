const GTM_ID_PATTERN = /^GTM-[A-Z0-9]{4,}$/;
const warnedIds = new Set<string>();

export function resolveGtmId(raw: string | null | undefined): string {
  const id = raw?.trim() ?? "";
  if (!id || GTM_ID_PATTERN.test(id)) return id;
  if (!warnedIds.has(id)) {
    warnedIds.add(id);
    console.warn(`[analytics] El ID de GTM "${id}" no tiene el formato GTM-XXXXXXX. No se carga Google Tag Manager.`);
  }
  return "";
}
