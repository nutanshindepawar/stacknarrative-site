/* State of Hotel Tech Brands - anonymous usage log for the explorer and competition analysis pages.
   Sends what visitors choose (categories, competitors searched, research requests, clicks) to the
   "explorer-user-inputs" Google Sheet (apps-script/explorer-inputs.gs). No cookies; the visitor id is a
   random string kept in this browser only. Email is only sent when a visitor types it in themselves. */
(() => {
  if (window.htbLog) return;
  const EP = (document.querySelector('meta[name="htb-log"]') || {}).content || "";
  let vid = "";
  try {
    vid = localStorage.getItem("htb_vid") || "";
    if (!vid) { vid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).replace(/-/g, "").slice(0, 12); localStorage.setItem("htb_vid", vid); }
  } catch (e) { vid = "s" + String(Math.random()).slice(2, 12); }
  const base = {
    visitor: vid,
    tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || ""),
    ref: (document.referrer || "").slice(0, 300),
    device: matchMedia("(max-width: 760px)").matches ? "phone" : "desktop",
  };
  let q = [];
  let timer = null;
  const flush = () => {
    if (!q.length) return;
    const events = q.splice(0, 50);
    if (!EP) return;
    const body = JSON.stringify({ events });
    try {
      const ok = navigator.sendBeacon && navigator.sendBeacon(EP, new Blob([body], { type: "text/plain;charset=utf-8" }));
      if (!ok) fetch(EP, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body, keepalive: true }).catch(() => {});
    } catch (e) { /* logging must never break the page */ }
    if (q.length) flush();
  };
  window.htbLog = (action, value, context, extra) => {
    const x = extra || {};
    q.push({ at: new Date().toISOString(), page: location.pathname, action: String(action), value: String(value == null ? "" : value).slice(0, 300), context: String(context == null ? "" : context).slice(0, 200), email: x.email ? String(x.email).slice(0, 200) : "", ...base });
    clearTimeout(timer);
    if (x.now) flush(); else timer = setTimeout(flush, 4000);
  };
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  window.htbLog("page_view", document.title);
})();
