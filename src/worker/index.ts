/// <reference lib="webworker" />

// Berfungsi untuk mendengarkan 'push' dari server Google/Apple
(self as any).addEventListener('push', (event: any) => {
  if (event.data) {
    try {
      const data = event.data.json();
      const options = {
        body: data.body,
        icon: data.icon || '/logo.png',
        badge: '/badge.png',
        vibrate: [100, 50, 100],
        data: {
          url: data.url || data.data?.url || '/'
        }
      };
      
      event.waitUntil(
        (self as any).registration.showNotification(data.title, options)
      );
    } catch (e) {
      console.error('Push event data parsing error:', e);
      // Fallback jika data bukan JSON
      const text = event.data.text();
      event.waitUntil(
        (self as any).registration.showNotification('Notifikasi Baru', {
          body: text,
          icon: '/logo.png'
        })
      );
    }
  }
});

// Menangani klik pada notifikasi tray
(self as any).addEventListener('notificationclick', (event: any) => {
  event.notification.close();
  event.waitUntil(
    (self as any).clients.openWindow(event.notification.data?.url || '/')
  );
});
