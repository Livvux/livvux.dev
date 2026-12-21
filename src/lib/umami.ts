// This portfolio's verified existing-account ID; empty disables the integration.
export const UMAMI_WEBSITE_ID = "28ddc8ae-3338-4f25-9e98-99a1df18ad0d";
export const UMAMI_SCRIPT_URL = "https://rpscripts.net/_sr/s.js";
const HOSTS = new Set(["livvux.dev", "www.livvux.dev"]);
const PRIVATE_PATH = /\/(?:api|admin|auth|account|login|checkout|reset|password|token|session|tools|opengraph-image|twitter-image)(?:\/|$)/i;
const PRIVATE_PARAMETER = /^(?:session(?:_?id)?|token|access_?token|refresh_?token|id_?token|code|state|key|email|order(?:_?id)?|customer(?:_?id)?|password|reset|auth|next)$/i;

export function validUmamiWebsiteId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

/** Only page owners may supply this path; blog owners resolve real content first. */
export function publicUmamiPath(value: string): string | null {
  if (!value.startsWith("/") || value.startsWith("//") || /[?#\\\s]/.test(value)) return null;
  try {
    const decoded = decodeURIComponent(value);
    if (PRIVATE_PATH.test(decoded) || /[?#\\\s]/.test(decoded)) return null;
  } catch { return null; }
  const path = value.replace(/\/+$/, "") || "/";
  return path === "/" || path === "/blog" || /^\/blog\/[a-z0-9][a-z0-9-]*(?:\/de)?$/.test(path) ? path : null;
}

interface PrivacySignals {
  doNotTrack?: string | null;
  msDoNotTrack?: string | null;
  globalPrivacyControl?: boolean;
}

export function umamiPageAllowed(id: string, expectedPath: string, url: URL, privacy: PrivacySignals, legacyDnt?: string | number | null): boolean {
  const path = publicUmamiPath(expectedPath);
  return validUmamiWebsiteId(id) && url.protocol === "https:" && url.port === "" &&
    url.username === "" && url.password === "" && HOSTS.has(url.hostname.toLowerCase()) &&
    path !== null && publicUmamiPath(url.pathname) === path &&
    ![...url.searchParams.keys(), ...new URLSearchParams(url.hash.slice(1)).keys()].some((key) => PRIVATE_PARAMETER.test(key)) &&
    ![privacy.doNotTrack, privacy.msDoNotTrack, legacyDnt].some((value) => value === 1 || value === "1" || value === "yes") &&
    privacy.globalPrivacyControl !== true;
}

interface Payload { website: string; hostname: string; url: string; title: string; referrer: string; name?: string; data?: Record<string, string>; }
interface UmamiSdk {
  track: (payload: Payload) => Promise<unknown>;
  getSession: () => { website: string };
}
declare global { interface Window { umami?: UmamiSdk; } }
let navigationPath: string | null = null;
let lastSentOwner: string | null = null;
let activeOwner: symbol | null = null;
let firstSent = false;
let loader: Promise<void> | null = null;
let loaderWebsite: string | null = null;
let loaderScript: HTMLScriptElement | null = null;
let ownedSdk: UmamiSdk | null = null;

/** The SDK's closure supplies request headers; payload.website cannot override it. */
function ownsSdk(id: string): boolean {
  try {
    const scripts = document.querySelectorAll<HTMLScriptElement>('script[data-website-id]');
    return loaderWebsite === id && ownedSdk !== null && window.umami === ownedSdk &&
      scripts.length === 1 && scripts[0] === loaderScript &&
      loaderScript.dataset.websiteId === id && ownedSdk.getSession().website === id;
  } catch { return false; }
}

/**
 * Only the referring site's origin (e.g. https://www.google.com/), so Umami can group the visit
 * by channel. Path, query and our own host are never sent.
 */
export function referrerOrigin(referrer: string, ownHost: string): string {
  const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");
  try {
    const url = new URL(referrer);
    if (!/^https?:$/.test(url.protocol) || bare(url.hostname) === bare(ownHost)) return "";
    return `${url.origin}/`;
  } catch { return ""; }
}

/** Observes committed route changes, including unmeasured pages; sends no request. */
export function observeUmamiNavigation(pathname: string): void {
  if (pathname !== navigationPath) {
    navigationPath = pathname;
    lastSentOwner = null;
  }
}

function loadTracker(id: string): Promise<void> {
  if (loader) return loaderWebsite === id ? loader : Promise.reject(new Error("Tracker ID conflict"));
  if (window.umami || document.querySelector('script[data-website-id]')) {
    return Promise.reject(new Error("An existing tracker owns this document"));
  }
  loaderWebsite = id;
  loader = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    loaderScript = script;
    script.id = "livvux-dev-umami-script";
    script.src = UMAMI_SCRIPT_URL;
    script.defer = true;
    script.referrerPolicy = "no-referrer";
    Object.assign(script.dataset, { websiteId: id, autoTrack: "false", doNotTrack: "true",
      excludeSearch: "true", excludeHash: "true", fetchCredentials: "omit", domains: [...HOSTS].join(",") });
    script.addEventListener("load", () => {
      ownedSdk = window.umami ?? null;
      if (ownsSdk(id)) resolve();
      else { ownedSdk = null; reject(new Error("Tracker SDK binding conflict")); }
    }, { once: true });
    script.addEventListener("error", () => reject(new Error("Tracker unavailable")), { once: true });
    document.head.append(script);
  });
  return loader;
}

/** One public rendered-page owner; cleanup cancels requests from departed routes. */
export function startUmamiPage(id: string, path: string, title: string, ownerKey = path): (() => void) | undefined {
  const allowed = () => umamiPageAllowed(id, path, new URL(window.location.href),
    navigator as Navigator & PrivacySignals, (window as Window & { doNotTrack?: string | number }).doNotTrack);
  if (!allowed() || (!loader && (window.umami || document.querySelector('script[data-website-id]')))) return;
  observeUmamiNavigation(window.location.pathname);
  const owner = Symbol();
  activeOwner = owner;
  const send = () => {
    if (activeOwner !== owner || lastSentOwner === ownerKey || document.visibilityState !== "visible" || !allowed() || !ownsSdk(id) || !ownedSdk) return;
    lastSentOwner = ownerKey;
    // document.referrer describes the full page load only; later SPA pageviews would be misattributed.
    const referrer = firstSent ? "" : referrerOrigin(document.referrer, window.location.hostname);
    firstSent = true;
    document.removeEventListener("visibilitychange", send);
    void ownedSdk.track({ website: id, hostname: window.location.hostname,
      url: publicUmamiPath(path) ?? "/", title, referrer }).catch(() => {});
  };
  void loadTracker(id).then(() => {
    if (activeOwner !== owner) return;
    document.addEventListener("visibilitychange", send);
    send();
  }).catch(() => {});
  return () => {
    if (activeOwner === owner) activeOwner = null;
    document.removeEventListener("visibilitychange", send);
  };
}

/** Fire-and-forget outcome event; gated like pageviews and never blocks the action. `data` is one short fixed label. */
export function trackUmamiEvent(name: "contact_click", data: Record<string, string>): void {
  try {
    const path = publicUmamiPath(window.location.pathname);
    if (!path || !ownedSdk || !ownsSdk(UMAMI_WEBSITE_ID) || !umamiPageAllowed(UMAMI_WEBSITE_ID, path, new URL(window.location.href),
      navigator as Navigator & PrivacySignals, (window as Window & { doNotTrack?: string | number }).doNotTrack)) return;
    void ownedSdk.track({ website: UMAMI_WEBSITE_ID, hostname: window.location.hostname, url: path, title: document.title,
      referrer: "", name, data }).catch(() => {});
  } catch { /* analytics failure must never affect the action */ }
}
