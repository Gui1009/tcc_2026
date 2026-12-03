import jwt from "jsonwebtoken"
import { WebSocket, WebSocketServer } from "ws"
import { exigirConversa, usuarioPodeAcessarConversa } from "../services/chatService.js"

const clientes = new Set()
function enviar(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload))
}
export function initChatWebSocket(server) {
  const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 8192,
    verifyClient: ({ origin }, done) => done(!origin || origin === process.env.FRONTEND_URL || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin), 403)
  })
  wss.on("connection", ws => {
    let expiracao
    let processando = false
    const autenticacao = setTimeout(() => ws.close(4001, "Autenticacao necessaria"), 5000)
    ws.on("error", () => {})
    ws.on("message", async raw => {
      if (processando) return
      processando = true
      try {
        const message = JSON.parse(raw.toString())
        if (message.tipo === "autenticar" && !ws.usuario) {
          const usuario = jwt.verify(message.token, process.env.JWT_SECRET)
          if (!["paciente", "candidato", "psicologo"].includes(usuario.tipo) || !usuario.exp) throw new Error("Usuario invalido")
          ws.usuario = usuario
          clearTimeout(autenticacao)
          expiracao = setTimeout(() => ws.close(4001, "Sessao expirada"), Math.min(Math.max(0, usuario.exp * 1000 - Date.now()), 2147483647))
          clientes.add(ws)
          enviar(ws, { tipo: "autenticado" })
        } else if (message.tipo === "assinar" && ws.usuario) {
          await exigirConversa(ws.usuario, Number(message.conversaId))
          ws.conversaId = Number(message.conversaId)
          enviar(ws, { tipo: "conectado" })
        } else if (message.tipo === "ping" && ws.usuario) {
          enviar(ws, { tipo: "pong" })
        } else { throw new Error("Protocolo invalido") }
      } catch {
        enviar(ws, { tipo: "erro", mensagem: "Conversa indisponivel ou sessao expirada." })
        ws.close(4001, "Acesso negado")
      } finally { processando = false }
    })
    ws.on("close", () => { clearTimeout(autenticacao); clearTimeout(expiracao); clientes.delete(ws) })
  })
  wss.on("close", () => { for (const ws of clientes) ws.close(); clientes.clear() })
  return wss
}
export async function broadcastConversa(conversa) {
  if (!conversa) return
  const ids = [conversa.pacienteUsuarioId, conversa.psicologo.usuarioId]
  await Promise.all([...clientes].filter(ws => ids.includes(ws.usuario?.id) && ws.conversaId === conversa.id).map(async ws => {
    if (ws.usuario.exp * 1000 <= Date.now() || !await usuarioPodeAcessarConversa(ws.usuario, conversa)) return ws.close(4001, "Acesso encerrado")
    // Only an invalidation signal; fetching message content requires authorization again.
    enviar(ws, { tipo: "mensagem_nova", conversaId: conversa.id })
  }))
}
