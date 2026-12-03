import { useEffect, useState } from "react"
import api from "../services/api"

export function useChatConnection(conversaId, atualizar) {
  const [estado, setEstado] = useState("Conectando…")
  useEffect(() => {
    if (!conversaId) return
    let encerrado = false
    let socket
    let timer
    let tentativas = 0
    let ultimaResposta = Date.now()
    let autenticado = false
    let bloqueado = false
    function conectar() {
      if (encerrado || bloqueado) return
      setEstado(navigator.onLine ? "Conectando…" : "Sem conexão")
      try {
        const url = new URL(import.meta.env.VITE_WS_URL || api.defaults.baseURL, window.location.origin)
        if (!import.meta.env.VITE_WS_URL) { url.protocol = url.protocol === "https:" ? "wss:" : "ws:"; url.pathname = `${url.pathname.replace(/\/$/, "")}/ws` }
        url.search = ""
        socket = new WebSocket(url)
        autenticado = false
        ultimaResposta = Date.now()
        socket.onopen = () => socket.send(JSON.stringify({ tipo: "autenticar", token: localStorage.getItem("token") }))
        socket.onmessage = event => {
          try {
            const mensagem = JSON.parse(event.data)
            ultimaResposta = Date.now()
            if (mensagem.tipo === "autenticado") {
              autenticado = true
              socket.send(JSON.stringify({ tipo: "assinar", conversaId }))
            }
            if (mensagem.tipo === "conectado") { tentativas = 0; setEstado("Conectado"); atualizar() }
            if (mensagem.tipo === "mensagem_nova") atualizar()
          } catch { socket.close() }
        }
        socket.onerror = () => socket.close()
        socket.onclose = event => {
          if (encerrado) return
          if (event.code === 4001) { bloqueado = true; setEstado("Acesso encerrado. Entre novamente."); atualizar(); return }
          setEstado(navigator.onLine ? "Reconectando…" : "Sem conexão")
          timer = setTimeout(conectar, Math.min(1000 * 2 ** tentativas++, 30000))
        }
      } catch { timer = setTimeout(conectar, 10000); setEstado("Atualizando periodicamente") }
    }
    function retomar() {
      if (document.visibilityState === "visible") atualizar()
      if (!bloqueado && (!socket || socket.readyState === WebSocket.CLOSED)) { clearTimeout(timer); conectar() }
    }
    conectar()
    const polling = setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) atualizar()
      if (socket?.readyState === WebSocket.OPEN && autenticado) {
        if (Date.now() - ultimaResposta > 35000) socket.close()
        else socket.send(JSON.stringify({ tipo: "ping" }))
      }
    }, 10000)
    window.addEventListener("online", retomar)
    document.addEventListener("visibilitychange", retomar)
    return () => {
      encerrado = true; clearTimeout(timer); clearInterval(polling); socket?.close()
      window.removeEventListener("online", retomar); document.removeEventListener("visibilitychange", retomar)
    }
  }, [conversaId, atualizar])
  return estado
}
