import { normalizeTelemetryPath } from "./page-view-path";

// The old notice recorded only a dismissal. Only a new affirmative decision
// creates an ID. Replacing it with "decline" withdraws consent across tabs.
export const CONSENT_KEY = "hindu-saints.bhaktihub.v1";

export function readConsent() {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    if (value === "decline") return value;
    return value && /^[a-f0-9-]{36}$/.test(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveConsent(allow: boolean) {
  try {
    const current = readConsent();
    const value = allow ? (current && current !== "decline" ? current : crypto.randomUUID()) : "decline";
    localStorage.setItem(CONSENT_KEY, value);
    return value;
  } catch {
    return null;
  }
}

// px.js hooks browser history globally, including CMS navigation, and sends
// full URLs. Use the same collector with only the public telemetry path.
export function trackPage(pathname: string) {
  if (location.origin !== "https://hindusaints.org") return;
  const path = normalizeTelemetryPath(pathname);
  if (!path || !/^\/[a-zA-Z0-9_/-]*$/.test(path)) return;
  const vid = readConsent();
  if (!vid || vid === "decline") return;

  void fetch("https://bhaktihub.io/t/collect", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    body: JSON.stringify({
      k: "2ba8ad04bb036e5f28c371f7",
      vid,
      type: "pageview",
      path,
      url: location.origin + path
    })
  }).catch(() => console.warn("BhaktiHub page view could not be delivered"));
}
