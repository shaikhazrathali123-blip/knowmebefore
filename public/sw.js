// Shows notifications when the app is closed. It keeps no pages and no chats on the phone.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let note = {};
  try { note = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification("Know Me First", { body: note.body || "Something new is waiting", tag: note.tag, renotify: Boolean(note.tag), icon: "/icon-192.png", badge: "/badge.png", data: { url: note.url || "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.location.origin).href;
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window" });
    if (open[0]) { await open[0].focus(); return open[0].navigate(url); }
    return self.clients.openWindow(url);
  })());
});
