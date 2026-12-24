type TrackingWindow = Window & {
  dataLayer?: unknown[];
  medicalDigitalGtmLoaded?: boolean;
};

const trackingWindow = () => window as TrackingWindow;

export function markGtmLoaded(): void {
  const target = trackingWindow();
  target.dataLayer = target.dataLayer || [];
  target.medicalDigitalGtmLoaded = true;
}

export function isGtmLoaded(): boolean {
  return typeof window !== "undefined" && trackingWindow().medicalDigitalGtmLoaded === true;
}

export function pushToDataLayer(entry: unknown): void {
  if (!isGtmLoaded()) return;
  trackingWindow().dataLayer!.push(entry);
}

export function track(event: string, params: Record<string, unknown> = {}): void {
  pushToDataLayer({ event, ...params });
}
