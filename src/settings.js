// Website-wide settings kept on this device. Applied once at start-up (see main.jsx).
const KEY = "gs_settings";
export const defaults = { zoom: 1, offers: true, orderUpdates: true, reduceMotion: false };
export const getSettings = () => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...defaults }; } };
export function applySettings(s = getSettings()) {
  document.body.style.zoom = "";
  const scale = Number(s.zoom);
  document.documentElement.style.fontSize = `${16 * (Number.isFinite(scale) ? Math.min(1.25, Math.max(0.85, scale)) : 1)}px`;
  document.documentElement.classList.toggle("reduce-motion", !!s.reduceMotion);
}
export function saveSettings(next) { localStorage.setItem(KEY, JSON.stringify(next)); applySettings(next); return next; }
applySettings();
