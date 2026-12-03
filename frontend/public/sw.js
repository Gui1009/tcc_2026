self.addEventListener("push", event => {
  let payload = {}
  try { payload = event.data?.json() || {} } catch { /* Use a generic notification. */ }
  event.waitUntil(self.registration.showNotification(payload.title || "Agenda", {
    body: payload.body || "Há uma atualização na sua agenda.",
    tag: payload.tag || "agenda", data: { url: /^\/chat\/conversa\/\d+$/.test(payload.url || "") ? payload.url : "/agenda" }
  }))
})

self.addEventListener("notificationclick", event => {
  event.notification.close()
  event.waitUntil((async () => {
    const destino = /^\/chat\/conversa\/\d+$/.test(event.notification.data?.url || "") ? event.notification.data.url : "/agenda"
    const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
    for (const janela of janelas) {
      if (new URL(janela.url).origin === self.location.origin) {
        await janela.navigate(destino)
        return janela.focus()
      }
    }
    return self.clients.openWindow(destino)
  })())
})
