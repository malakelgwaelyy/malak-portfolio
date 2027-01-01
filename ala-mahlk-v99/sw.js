const CACHE = "year-planner-v102";
const SHELL = ["/","/index.html","/app-1.b64?v=myd1f612","/app-2.b64?v=myd1f612","/app-3.b64?v=myd1f612","/app-4.b64?v=myd1f612","/app-5.b64?v=myd1f612","/app-6.b64?v=myd1f612","/app-7.b64?v=myd1f612","/app-8.b64?v=myd1f612","/app-9.b64?v=myd1f612","/app-10.b64?v=myd1f612","/app-11.b64?v=myd1f612","/app-12.b64?v=myd1f612","/app-13.b64?v=myd1f612","/app-14.b64?v=myd1f612","/app-15.b64?v=myd1f612","/app-16.b64?v=myd1f612","/app-17.b64?v=myd1f612","/app-18.b64?v=myd1f612","/app-19.b64?v=myd1f612","/app-20.b64?v=myd1f612","/app-21.b64?v=myd1f612","/app-22.b64?v=myd1f612","/app-23.b64?v=myd1f612","/app-24.b64?v=myd1f612","/app-25.b64?v=myd1f612","/app-26.b64?v=myd1f612","/app-27.b64?v=myd1f612","/quran-1.b64","/quran-2.b64","/quran-3.b64","/quran-4.b64","/quran-5.b64","/quran-6.b64","/quran-7.b64","/quran-8.b64","/notify-meme.jpg","/plan-meme.jpg","/apple-touch-icon.png","/icon-192.png","/icon-512.png","/style-1.b64?v=myd1f612","/manifest.webmanifest","/icon.svg","/fonts/amiri-quran-arabic-400-normal.woff2","/fonts/amiri-quran-extra-400-normal.woff2","/fonts/tajawal-arabic-400-normal.woff2","/fonts/tajawal-arabic-500-normal.woff2","/fonts/tajawal-arabic-700-normal.woff2","/fonts/tajawal-arabic-800-normal.woff2","/fonts/tajawal-arabic-900-normal.woff2","/fonts/tajawal-latin-400-normal.woff2","/fonts/tajawal-latin-500-normal.woff2","/fonts/tajawal-latin-700-normal.woff2","/fonts/tajawal-latin-800-normal.woff2","/fonts/tajawal-latin-900-normal.woff2"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match("/index.html")))
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const action = e.action || "";
  if (action === "wird-later") return; // «لسه» — next hourly slot will ask again
  const url = action === "water-log" ? "/#water-log"
    : action === "wird-read" ? "/#wird-read"
    : (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
    for (const c of list) {
      if ("focus" in c) {
        try { c.postMessage({ type: "yp-action", action, url }); } catch {}
        try { if ("navigate" in c) await c.navigate(url); } catch {}
        return c.focus();
      }
    }
    return clients.openWindow(url);
  }));
});
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { title: "على مهلك", body: e.data ? e.data.text() : "" }; }
  const title = data.title || "على مهلك 🌿";
  const opts = {
    body: data.body || "", tag: data.tag || "ala-mahlak",
    icon: data.meme ? "/notify-meme.jpg" : "/icon.svg", badge: "/icon.svg",
    dir: "rtl", lang: "ar", data: { url: data.url || "/" },
  };
  if (data.meme) opts.image = "/notify-meme.jpg";
  if (Array.isArray(data.actions) && data.actions.length) opts.actions = data.actions;
  e.waitUntil(self.registration.showNotification(title, opts));
});
self.addEventListener("pushsubscriptionchange", (e) => {
  e.waitUntil((async () => {
    try {
      const cfg = await fetch("/api/push-config").then((r) => r.json());
      if (!cfg.publicKey) return;
      const padding = "=".repeat((4 - (cfg.publicKey.length % 4)) % 4);
      const raw = atob((cfg.publicKey + padding).replace(/-/g, "+").replace(/_/g, "/"));
      const key = Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
      const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      await fetch("/api/push-subscribe", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON(), entries: [] }),
      });
      // Entries re-sync next time the app opens (yp-push-sync hash cleared by mismatch).
      const clientsList = await clients.matchAll({ type: "window" });
      clientsList.forEach((c) => c.postMessage({ type: "yp-push-resubscribed" }));
    } catch { /* next app open re-subscribes */ }
  })());
});
