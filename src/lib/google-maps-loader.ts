/* Loads the Google Maps JavaScript API once, using the managed browser key. */

declare global {
  interface Window {
    __cosmosMapsInit?: () => void;
    google?: any;
  }
}

let promise: Promise<any> | null = null;

export const MAPS_BROWSER_KEY = import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY'] as
  | string
  | undefined;

const TRACKING_ID = import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID'] as
  | string
  | undefined;

export function loadGoogleMaps(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  if (promise) return promise;
  if (!MAPS_BROWSER_KEY) return Promise.reject(new Error("Google Maps key unavailable"));

  promise = new Promise((resolve, reject) => {
    window.__cosmosMapsInit = () => resolve(window.google!.maps);
    installAuthFailureHook();
    const s = document.createElement("script");
    const params = new URLSearchParams({
      key: MAPS_BROWSER_KEY,
      loading: "async",
      callback: "__cosmosMapsInit",
      libraries: "geometry",
    });
    if (TRACKING_ID) params.set("channel", TRACKING_ID);
    s.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    s.async = true;
    s.onerror = () => reject(new Error("Failed to load Google Maps"));
    document.head.appendChild(s);
  });
  return promise;
}

/* Google calls window.gm_authFailure when the API key is rejected (e.g. the
   managed key's referrer allowlist doesn't cover this domain). */
const authFailureListeners = new Set<() => void>();
let authFailed = false;

function installAuthFailureHook() {
  if (typeof window === "undefined") return;
  (window as any).gm_authFailure = () => {
    authFailed = true;
    authFailureListeners.forEach((l) => l());
  };
}

export function onMapsAuthFailure(cb: () => void): () => void {
  installAuthFailureHook();
  if (authFailed) cb();
  authFailureListeners.add(cb);
  return () => authFailureListeners.delete(cb);
}

