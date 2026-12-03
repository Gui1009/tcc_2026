import api from "./api"

export async function ativarNotificacoes() {
  if (!window.isSecureContext || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    throw new Error("Abra o sistema por HTTPS em um navegador compatível. No iPhone, adicione à Tela de Início e abra por ela.")
  }
  const permissao = await Notification.requestPermission()
  if (permissao !== "granted") throw new Error("Notificações não autorizadas. Você ainda pode usar o calendário.")
  const { data } = await api.get("/auth/notificacoes/config")
  if (!data.publicKey) throw new Error("As notificações precisam ser configuradas no servidor. O calendário já pode ser utilizado.")
  await navigator.serviceWorker.register("/sw.js")
  const registro = await navigator.serviceWorker.ready
  let inscricao = await registro.pushManager.getSubscription()
  if (!inscricao) {
    const base64 = data.publicKey.replace(/-/g, "+").replace(/_/g, "/")
    const chave = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
    inscricao = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave })
  }
  await api.post("/auth/notificacoes/inscricoes", inscricao.toJSON())
}

export async function desativarNotificacoes() {
  if (!("serviceWorker" in navigator)) return
  const registro = await navigator.serviceWorker.getRegistration()
  const inscricao = await registro?.pushManager.getSubscription()
  if (!inscricao) return
  try { await api.delete("/auth/notificacoes/inscricoes", { data: { endpoint: inscricao.endpoint }, timeout: 10000 }) }
  finally { await inscricao.unsubscribe() }
}
