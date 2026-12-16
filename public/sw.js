// Shows the "it's time to send your wish" alarm and opens WhatsApp when it's tapped.
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "It's time to send your wish 🎉", {
      body: data.body || "Tap to send it on WhatsApp.",
      icon: "/pwa-icon?s=192",
      badge: "/pwa-icon?s=96",
      data: { url: data.url || "/" },
      requireInteraction: true,
      vibrate: [200, 100, 200, 100, 400],
      tag: "wish-time",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data.url));
});
